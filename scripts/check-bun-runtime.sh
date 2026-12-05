#!/usr/bin/env bash
# S13 runtime regression check (docs/bun-pilot.md): runs `bun run db:generate`, `bun run build`,
# `bun run start` and `bun run dev` from package.json and fails unless the Prisma CLI and Next.js
# run on Bun. Linux only (reads /proc; needs ps, ss and curl).
#
# Needs installed dependencies and the build env (DATABASE_URL and the Clerk keys; the CI
# placeholders work). No database or Clerk instance is needed. It rewrites .next and
# src/generated/prisma; it does not rewrite AGENTS.md. Usage: bun run check:bun-runtime [port]
# (default 3317)
set -euo pipefail

fail() {
  printf 'FAIL: %s\n' "$*" >&2
  exit 1
}

cd "$(dirname "$0")/.."
port=${1:-3317}
[[ $port =~ ^[0-9]+$ ]] || fail "port must be a number, got: $port"
work=$(mktemp -d)
server_pid=

# `next dev` adds a managed block to AGENTS.md when it detects an AI coding agent from these
# variables (next/dist/compiled/@vercel/detect-agent in Next.js 16.4). Unset them so the dev server
# leaves the file alone. The check never restores a snapshot of AGENTS.md, so edits made while it
# runs are kept.
unset AI_AGENT CURSOR_TRACE_ID CURSOR_AGENT CURSOR_EXTENSION_HOST_ROLE GEMINI_CLI CODEX_SANDBOX \
  CODEX_CI CODEX_THREAD_ID ANTIGRAVITY_AGENT AUGMENT_AGENT OPENCODE_CLIENT CLAUDECODE CLAUDE_CODE \
  CLAUDE_CODE_IS_COWORK REPL_ID COPILOT_MODEL COPILOT_ALLOW_ALL COPILOT_GITHUB_TOKEN
agent_rules_marker='<!-- BEGIN:nextjs-agent-rules -->'
had_agent_rules=false
if grep -qsF -- "$agent_rules_marker" AGENTS.md; then
  had_agent_rules=true
fi

cleanup() {
  if [[ -n $server_pid ]]; then
    kill -- -"$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  # Fallback for a detection signal the list above misses (a new variable or Devin's /opt/.devin):
  # remove only the block `next dev` added, with the helper Next.js itself uses to remove it.
  if [[ $had_agent_rules == false ]] && grep -qsF -- "$agent_rules_marker" AGENTS.md; then
    if bun -e 'require("next/dist/server/lib/generate-agent-files").removeAgentRulesFiles(".")'; then
      echo 'NOTE: removed the agent rules block that next dev added to AGENTS.md' >&2
    else
      echo 'WARN: next dev added an agent rules block to AGENTS.md; remove it by hand' >&2
    fi
  fi
  rm -rf "$work"
}
trap cleanup EXIT

# NODE_OPTIONS and BUN_OPTIONS below are split on spaces, so the temporary path must be plain.
[[ $work =~ ^/[A-Za-z0-9/._-]+$ ]] ||
  fail "temporary directory $work has unsupported characters; set TMPDIR to a plain path"

# The guards below write to these logs. The generated files are static: they read the log paths
# from the environment, so no path is ever pasted into shell or JavaScript source.
export BUN_CHECK_NODE_LOG="$work/node-calls" BUN_CHECK_BUN_LOG="$work/bun-processes"

# Guard 1: any `node` looked up on PATH records the call and exits 97. A script reverted to Node
# (`next build`, `bun next build`, `npx next build`, `bunx prisma generate`) starts its CLI through
# the `#!/usr/bin/env node` shebang and trips this. `bun --bun` puts its own node->bun shim first
# on PATH, so `node` calls nested inside a Bun-run CLI never reach the fake.
mkdir "$work/bin"
cat >"$work/bin/node" <<'EOF'
#!/bin/sh
printf 'node (from PATH) %s\n' "$*" >>"$BUN_CHECK_NODE_LOG"
exit 97
EOF
chmod +x "$work/bin/node"
export PATH="$work/bin:$PATH"

# Guard 2: every Node process that inherits this environment, including one started through an
# absolute path such as /usr/bin/node, preloads this file, records itself and exits 97. Bun does
# not apply NODE_OPTIONS' --require; the version check keeps it harmless if a later Bun does.
cat >"$work/node-tripwire.cjs" <<'EOF'
if (!process.versions.bun) {
  const argv = [process.execPath, ...process.argv.slice(1)].join(' ');
  require('node:fs').appendFileSync(process.env.BUN_CHECK_NODE_LOG, `node ${argv}\n`);
  process.exit(97);
}
EOF
export NODE_OPTIONS="--require=$work/node-tripwire.cjs${NODE_OPTIONS:+ $NODE_OPTIONS}"

# Guard 3 (db:generate only): Bun preloads this file, through BUN_OPTIONS, into each JavaScript
# process it runs, so the check sees which runtime ran the Prisma CLI. `prisma generate` finishes
# in about a second, too fast to catch reliably by sampling the process tree.
cat >"$work/bun-probe.cjs" <<'EOF'
const runtime = process.versions.bun ? 'bun' : 'node';
const argv = process.argv.slice(1).join(' ');
require('node:fs').appendFileSync(process.env.BUN_CHECK_BUN_LOG, `${runtime} ${argv}\n`);
EOF

no_node_calls() {
  if [[ -s $BUN_CHECK_NODE_LOG ]]; then
    fail "$1 started Node: $(head -n 3 "$BUN_CHECK_NODE_LOG")"
  fi
}

# Print "pid exe-name cmdline" for a process and all of its descendants.
process_tree() {
  local pids=("$1") i=0 pid child exe
  while ((i < ${#pids[@]})); do
    for child in $(ps -o pid= --ppid "${pids[i]}" 2>/dev/null || true); do
      pids+=("$child")
    done
    i=$((i + 1))
  done
  for pid in "${pids[@]}"; do
    exe=$(readlink "/proc/$pid/exe" 2>/dev/null) || continue
    printf '%s %s %s\n' "$pid" "${exe##*/}" "$(tr '\0' ' ' <"/proc/$pid/cmdline" 2>/dev/null)"
  done
}

# Guard 4: the Next.js CLI process is the bun binary and no process in the tree is a Node binary.
assert_bun_tree() {
  local name=$1 snapshot=$2
  if ! grep -Eq "^[0-9]+ bun .*next $name( |\$)" "$snapshot"; then
    fail "bun run $name: no bun process ran 'next $name'. Processes seen:
$(sort -u -k2 "$snapshot" | cut -d' ' -f2-)"
  fi
  if grep -Eq '^[0-9]+ node(js)? ' "$snapshot"; then
    fail "bun run $name: a Node process ran: $(grep -E '^[0-9]+ node(js)? ' "$snapshot" | head -n 1)"
  fi
}

echo '==> bun run db:generate'
BUN_OPTIONS="--preload=$work/bun-probe.cjs${BUN_OPTIONS:+ $BUN_OPTIONS}" \
  bun run db:generate >"$work/db-generate.log" 2>&1 || {
  tail -n 20 "$work/db-generate.log" >&2
  no_node_calls db:generate
  fail 'bun run db:generate failed'
}
no_node_calls db:generate
if ! grep -Eq '^bun [^ ]*prisma[^ ]* generate( |$)' "$BUN_CHECK_BUN_LOG" 2>/dev/null; then
  fail "bun run db:generate: no Bun process ran 'prisma generate'. Bun processes seen:
$(cut -c1-200 "$BUN_CHECK_BUN_LOG" 2>/dev/null || echo none)"
fi
echo 'db:generate: OK (a Bun process ran prisma generate, no Node)'

echo '==> bun run build'
bun run build >"$work/build.log" 2>&1 &
build_pid=$!
while kill -0 "$build_pid" 2>/dev/null; do
  process_tree "$build_pid" >>"$work/build.tree"
  sleep 0.5
done
wait "$build_pid" || {
  tail -n 40 "$work/build.log" >&2
  no_node_calls build
  fail 'bun run build failed'
}
no_node_calls build
assert_bun_tree build "$work/build.tree"
echo "build: OK ($(grep -Ec '^[0-9]+ bun ' "$work/build.tree") bun process samples, no Node)"

# Start a server script, wait for /api/health (no database or Clerk needed), then check that the
# process that owns the listening socket is the bun binary and belongs to this script's tree.
check_server() {
  local name=$1 code=000 deadline=$((SECONDS + 180)) listeners pid exe
  if ss -Hltn "sport = :$port" | grep -q .; then
    fail "port $port is already in use; pass a free port"
  fi
  echo "==> bun run $name --port $port"
  # setsid makes the server a process group leader so cleanup can stop its whole tree.
  setsid bun run "$name" --port "$port" >"$work/$name.log" 2>&1 &
  server_pid=$!
  until [[ $code == 200 ]]; do
    if ! kill -0 "$server_pid" 2>/dev/null; then
      tail -n 40 "$work/$name.log" >&2
      no_node_calls "$name"
      fail "bun run $name exited before serving /api/health"
    fi
    ((SECONDS < deadline)) || fail "bun run $name: /api/health did not return 200 within 180 s"
    sleep 1
    code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 60 \
      "http://localhost:$port/api/health" || true)
  done

  process_tree "$server_pid" >"$work/$name.tree"
  listeners=$(ss -Hltnp "sport = :$port" | grep -o 'pid=[0-9]*' | cut -d= -f2 | sort -u || true)
  [[ -n $listeners ]] || fail "bun run $name: found no process listening on :$port"
  for pid in $listeners; do
    exe=$(readlink "/proc/$pid/exe" || echo unknown)
    [[ ${exe##*/} == bun ]] || fail "bun run $name: :$port is served by $exe, not Bun"
    grep -q "^$pid " "$work/$name.tree" || fail "bun run $name: listener $pid is not its child"
  done
  no_node_calls "$name"
  assert_bun_tree "$name" "$work/$name.tree"
  echo "$name: OK (listener pid ${listeners//$'\n'/ } is $exe, no Node)"

  pid=$server_pid
  kill -- -"$pid"
  wait "$pid" 2>/dev/null || true
  server_pid=
  # Let the rest of the group shut down and free the port before the next server starts.
  for _ in {1..20}; do
    ss -Hltn "sport = :$port" | grep -q . || return 0
    sleep 0.5
  done
  kill -KILL -- -"$pid" 2>/dev/null || true
}

check_server start
check_server dev
echo 'Bun runtime check passed: db:generate, build, start and dev run on Bun.'
