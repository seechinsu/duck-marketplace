#!/usr/bin/env bash
# S13 runtime regression check (docs/bun-pilot.md): runs `bun run build`, `bun run start` and
# `bun run dev` from package.json and fails unless Next.js runs on Bun. Also checks
# `bun run db:generate`. Linux only (reads /proc; needs ps, ss and curl).
#
# Needs installed dependencies and the build env (DATABASE_URL and the Clerk keys; the CI
# placeholders work). No database or Clerk instance is needed. It rewrites .next and
# src/generated/prisma. Usage: bun run check:bun-runtime [port] (default 3317)
set -euo pipefail

cd "$(dirname "$0")/.."
port=${1:-3317}
work=$(mktemp -d)
server_pid=
# When `next dev` detects an AI coding agent, it appends a managed block to AGENTS.md. Keep the
# file as it was before the check.
cp AGENTS.md "$work/AGENTS.md"

cleanup() {
  if [[ -n $server_pid ]]; then
    kill -- -"$server_pid" 2>/dev/null || true
  fi
  cmp -s "$work/AGENTS.md" AGENTS.md || cp "$work/AGENTS.md" AGENTS.md
  rm -rf "$work"
}
trap cleanup EXIT

fail() {
  printf 'FAIL: %s\n' "$*" >&2
  exit 1
}

# Guard 1: any `node` looked up on PATH records the call and exits 97. A script reverted to Node
# (`next build`, `bun next build`, `npx next build`, `bunx prisma generate`) starts its CLI through
# the `#!/usr/bin/env node` shebang and trips this. `bun --bun` puts its own node->bun shim first
# on PATH, so `node` calls nested inside a Bun-run CLI never reach the fake.
mkdir "$work/bin"
printf '#!/bin/sh\necho "node $*" >>"%s/node-calls"\nexit 97\n' "$work" >"$work/bin/node"
chmod +x "$work/bin/node"
export PATH="$work/bin:$PATH"

no_node_calls() {
  if [[ -s $work/node-calls ]]; then
    fail "$1 started Node from PATH: $(head -n 3 "$work/node-calls")"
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

# Guard 2: the Next.js CLI process is the bun binary and no process in the tree is a Node binary.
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
bun run db:generate >"$work/db-generate.log" 2>&1 || {
  tail -n 20 "$work/db-generate.log" >&2
  no_node_calls db:generate
  fail 'bun run db:generate failed'
}
no_node_calls db:generate
echo 'db:generate: OK (no Node started)'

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
