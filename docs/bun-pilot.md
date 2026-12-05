# S13 Bun runtime pilot

**Result (2026-12-05): local checks passed; live gate still open.** Tested Bun 1.4.5, Next.js 16.4.6 and Node 26.13.1 (fallback) on Debian 12 arm64. Used the CI `test` job's placeholder Clerk and database settings for builds. HTTP checks used placeholder Clerk settings and, where noted, a disposable PostgreSQL 15.20 instance without external credentials.

## Pilot gate ([audit §8.3](modernization-audit.md#83-plan-for-scope-c-on-aws-ecs))

- **Needs live credentials — Clerk sign-in/sign-up and proxy route protection.** With no session, `curl -sS -o /dev/null -w '%{http_code} %{redirect_url}\n' http://localhost:3313/dashboard` returned 307 to Clerk sign-in in both dev and production. `/user-profile` did too. Did not follow the placeholder redirect. Complete the [live Clerk checks](#clerk-and-the-protected-api) to verify authenticated access.
- **Verified offline/partially — Protected API 401 and 200.** `bash scripts/bun-pilot-smoke.sh http://localhost:3313` got HTTP 401 `{"error":"Unauthorized"}` on `GET /api/protected` in dev and production. The authenticated 200 requires [live Clerk checks](#clerk-and-the-protected-api).
- **Verified — Prisma relations and transaction write.** `bun run db:migrate:deploy` applied all three migrations and `bun run db:seed` loaded four products. The [transaction probe](#prisma-probe) read `LAPTOP-001` with seller `Sample Seller`, category `Electronics`, and an empty reviews collection. The stock update committed (`10 → 11`) and was restored. The HTTP smoke test got 200 from `/products` and found `Sample Seller` on the page. With no database running, `/products` instead returned 500 and logged Prisma `P1001` (database unreachable); the page does not handle that error itself.
- **Verified — RSC streaming with Suspense.** In a scratch copy, added a dynamic App Router page (`await connection()` from `next/server`) with `<Suspense fallback={<p>pilot-stream-waiting</p>}>` around an async Server Component. The child waited 1,200 ms and rendered `pilot-stream-done (Bun ${process.versions.bun})`. After `bun --bun next build` and `bun --bun next start --port 3315`, a `fetch('http://localhost:3315/pilot-stream')` reader got HTTP 200 and asserted that the fallback arrived in an earlier chunk (422 ms) than the resolved child with `Bun 1.4.5` (1,561 ms). The existing `/products` boundary maps data already fetched before rendering, so it is not a reliable streaming probe.
- **Verified — GraphQL Yoga 6 query.** The smoke test POSTed `{"query":"{ hello }"}` to `/api/graphql` and got HTTP 200 `{"data":{"hello":"Hello from Duck GraphQL!"}}` in dev and production.
- **Needs live credentials — S3 presigned upload.** `bun --conditions=react-server -e '…'` called `createPresignedUploadUrl` with placeholder AWS settings and the real signer. It verified the bucket hostname, generated key, 300-second expiry, and presence of `X-Amz-Signature` without a network PUT. Complete the [live upload](#s3-presigned-put) against a real bucket.
- **Needs live credentials — SendGrid sandbox send.** `bun run test` passed the mocked `sendEmail` tests. A `bun -e` probe with the real SDK and a stub HTTP client verified the request to `/v3/mail/send` serializes `mail_settings.sandbox_mode.enable: true`. Complete the [live sandbox check](#sendgrid-sandbox) for API acceptance.
- **Verified — next/image and sharp.** In the scratch copy, `bun -e 'import sharp from "sharp"; await sharp({ create: { width: 128, height: 128, channels: 3, background: "blue" } }).png().toFile("public/pilot.png");'` generated the source PNG. After building and starting on Bun, `curl -fSs -H 'Accept: image/webp' -o /tmp/s13-image.webp 'http://localhost:3315/_next/image?url=%2Fpilot.png&w=32&q=75'` returned HTTP 200 with `Content-Type: image/webp`. `sharp('/tmp/s13-image.webp').metadata()` under Bun 1.4.5 with sharp 0.35.6 confirmed a 32×32 WebP. The app's only `next/image` component is not used by a page, so the test called the optimizer directly.
- **Verified — Repeated standalone output (oven-sh/bun#25656).** With `output: 'standalone'` set only in a scratch copy's `next.config.ts`, [three consecutive clean builds](#build-and-start-evidence) each produced a nonempty `.next/standalone/server.js` (7,738 bytes). This verifies local output generation, not Docker or the standalone server entrypoint; those belong to S8.
- **Verified — No `CLIENT_HOOK_DYNAMIC` observed (vercel/next.js#99755).** `grep -nF CLIENT_HOOK_DYNAMIC /tmp/s13-first-checks.log /tmp/s13-standalone-[123].log /tmp/s13-smoke-start.log /tmp/s13-smoke-dev.log /tmp/s13-probes-build.log /tmp/s13-probes-start.log` exited 1 (no matches). No claim is made for live authenticated flows.

## Build and start evidence

The CI-equivalent command passed with the `test` job placeholder settings. The build script ran `bun --bun next build`; `bun run db:generate` also passed using `bunx --bun prisma generate`.

```bash
bun install --frozen-lockfile && bunx prisma generate && bun run lint && \
  bun run format:check && bun run typecheck && bun run test && bun run build
```

Lint reported five existing unused-variable warnings and no errors. Vitest passed 57 tests. On Node 26.13.1, `npx next build` also passed. The proposed non-required `node-fallback` job is in the S13 PR description; the owner needs to add it to `pr-checks.yml` under `jobs:`. The required `test` job is unchanged and now picks up the Bun build script.

For the local HTTP checks, ran `bun run dev --port 3313` and, separately after building, `bun run start --port 3313`, then ran the smoke script against each server. `/` and `/products` returned 200 with the seeded database. In this environment, explicitly binding `--hostname 127.0.0.1` led to request timeouts and a proxy `ECONNREFUSED` in the start log; the default bind worked, and `--hostname localhost` returned 200 from `/` in a separate start check.

To reproduce the standalone check, use a disposable copy with dependencies installed and Prisma generated. Add `output: 'standalone'` to the copy's `next.config.ts` (do not commit it) and run with the same build settings:

```bash
for i in 1 2 3; do
  rm -rf .next
  bun --bun next build >"/tmp/s13-standalone-$i.log" 2>&1 || exit 1
  test -s .next/standalone/server.js || exit 1
done
```

## Runtime regression check

The smoke script only checks HTTP responses, so a server started on Node would pass it too. Two checks catch a revert to Node:

- **`src/test/runtime-scripts.test.ts`** runs in `bun run test`, part of the required CI `test` job. It fails if `dev`, `build` or `start` no longer starts with `bun --bun next <command>`, or if a Prisma CLI script no longer uses `bunx --bun prisma`.
- **`bun run check:bun-runtime [port]`** (`scripts/check-bun-runtime.sh`, default port 3317) runs `bun run db:generate`, `bun run build`, `bun run start` and `bun run dev` from `package.json`. It needs Linux, installed dependencies and the build env (the CI placeholders work), but no database. It rewrites `.next` and the generated Prisma client. Its guards:
  - **Node on `PATH`:** a fake `node` comes first on `PATH`; it records each call and exits 97. A script reverted to Node fails as soon as a CLI starts through its `#!/usr/bin/env node` shebang. `bun --bun` puts its own node→bun shim ahead of the fake, so nested `node` calls still run on Bun.
  - **Node from any path:** `NODE_OPTIONS=--require=<tripwire>` makes every Node process that inherits the environment, including `/usr/bin/node …`, record itself and exit 97. Bun 1.4.5 does not apply `--require` from `NODE_OPTIONS`.
  - **Prisma runtime:** during `db:generate`, `BUN_OPTIONS=--preload=<probe>` makes each Bun JavaScript process record its arguments. The check requires a Bun process that ran `prisma generate`, so a Prisma CLI started on Node without the inherited `NODE_OPTIONS` still fails.
  - **Next.js runtime:** while the build runs, the check samples the process tree and requires the `next build` process to be the `bun` binary. For `start` and `dev`, it waits for `GET /api/health` to return 200. It then requires the process listening on the port (from `ss -ltnp`) to be the `bun` binary in the script's own process tree. No process in a sampled tree may be a Node binary.

  The fake `node`, tripwire and probe are static files. They read their log paths from environment variables, and the check refuses a temporary directory path with characters other than letters, digits, `/`, `.`, `_` and `-`.

  `next dev` adds a managed block to `AGENTS.md` when it detects an AI coding agent from the environment. The check unsets the variables that Next.js 16.4 checks, so the dev server leaves `AGENTS.md` alone. The check never restores a snapshot of the file. If `next dev` still adds its block, for example after detecting a variable that a later Next.js adds, the check removes only that block with Next.js's own `removeAgentRulesFiles` helper. Other edits to `AGENTS.md` made while the check runs are kept.

Evidence (2026-12-05, Bun 1.4.5, Next.js 16.4.6, Linux aarch64, CI placeholder env, run with `AI_AGENT=opencode` set):

```text
$ bun run check:bun-runtime
==> bun run db:generate
db:generate: OK (a Bun process ran prisma generate, no Node)
==> bun run build
build: OK (33 bun process samples, no Node)
==> bun run start --port 3317
start: OK (listener pid 17242 is /home/ubuntu/.bun/bin/bun, no Node)
==> bun run dev --port 3317
dev: OK (listener pid 17320 is /home/ubuntu/.bun/bin/bun, no Node)
Bun runtime check passed: db:generate, build, start and dev run on Bun.
```

`AGENTS.md` was unchanged afterwards. Each script was then reverted in a scratch edit of `package.json`, one at a time, and the check failed every time:

| Reverted script | Failure |
| --- | --- |
| `db:generate`: `prisma generate` or `bunx prisma generate` | `db:generate started Node: node (from PATH) …/node_modules/.bin/prisma generate` |
| `db:generate`: `/usr/bin/node node_modules/prisma/build/index.js generate` | `db:generate started Node: node /usr/bin/node …/prisma/build/index.js generate` |
| `db:generate`: `env -u NODE_OPTIONS /usr/bin/node node_modules/prisma/build/index.js generate` | `bun run db:generate: no Bun process ran 'prisma generate'` |
| `build`: `next build` | `build started Node: node (from PATH) …/node_modules/.bin/next build` |
| `build`: `/usr/bin/node node_modules/next/dist/bin/next build` | `build started Node: node /usr/bin/node …/next/dist/bin/next build` |
| `start`: `/usr/bin/node node_modules/next/dist/bin/next start` | `start started Node: node /usr/bin/node …/next/dist/bin/next start --port 3317` |
| `dev`: `next dev` | `dev started Node: node (from PATH) …/node_modules/.bin/next dev --port 3317` |

Earlier runs of the check also failed for `bun next build`, `next start` and `npx next dev`. A port already in use fails before the server starts, so another server can't answer for it. With `TMPDIR` set to a path containing a space, the check stopped before running anything and removed its temporary directory. To test the `AGENTS.md` fallback, the agent variables were left set in a scratch copy of the script, and the `Updated:` line of `AGENTS.md` was edited while `next dev` was running. The copy reported `NOTE: removed the agent rules block that next dev added to AGENTS.md`, and only the edited `Updated:` line remained in `git diff`. The guard test failed for `build: "next build"` and `db:push: "bunx prisma db push"`.

The owner can run the check in CI. Add this step to the `test` job in `.github/workflows/pr-checks.yml` after `Build`. It runs `bun run build` again; the whole check took under 20 seconds locally.

```yaml
- name: Check the Bun runtime
  run: bun run check:bun-runtime
```

### Prisma probe

Run against a disposable local database after `bun run db:migrate:deploy` and `bun run db:seed`:

```bash
bun -e '
import assert from "node:assert/strict";
import { prisma } from "./src/lib/db";
const where = { sku: "LAPTOP-001" };
try {
  const product = await prisma.product.findUniqueOrThrow({
    where, include: { seller: true, category: true, reviews: true },
  });
  assert.equal(product.seller.name, "Sample Seller");
  assert.equal(product.category.name, "Electronics");
  assert.ok(Array.isArray(product.reviews));
  await prisma.$transaction(tx => tx.product.update({ where, data: { stock: { increment: 1 } } }));
  const updated = await prisma.product.findUniqueOrThrow({ where });
  assert.equal(updated.stock, product.stock + 1);
  await prisma.product.update({ where, data: { stock: product.stock } });
  console.log(`Committed stock ${product.stock} -> ${updated.stock}, then restored`);
} finally {
  await prisma.$disconnect();
}'
```

## Remaining live checks (owner)

Use a disposable database, Clerk development instance, test bucket and SendGrid test configuration. Keep credentials in an untracked `.env.local` or the corresponding credential provider. Do not add them or signed URLs to the pilot report.

### Clerk and the protected API

1. Follow [Clerk Authentication Setup](../README.md#clerk-authentication-setup) with development credentials in `.env.local` and set `DATABASE_URL` to your disposable local database. Run `bun run db:generate && bun --env-file=.env.local run db:migrate:deploy && bun --env-file=.env.local run db:seed`, then `bun run build && bun run start --hostname localhost --port 3313`. Rebuild when changing public Clerk settings; Next inlines them at build time.
2. In a signed-out browser at `http://localhost:3313`, open `/dashboard` and `/user-profile` and confirm each redirects to sign-in. Visit `/api/protected` and confirm 401. Sign up via `/sign-up` and complete any verification. Sign out, sign back in via `/sign-in`, and confirm `/dashboard` and `/user-profile` now load.
3. From the signed-in browser's console on the same origin, run:

   ```js
   const get = await fetch('/api/protected');
   const post = await fetch('/api/protected', {
     method: 'POST',
     headers: { 'Content-Type': 'application/json' },
     body: JSON.stringify({ message: 'quack' }),
   });
   console.log(get.status, post.status, !!(await get.json()).userId, (await post.json()).data?.message);
   ```

   Expect `200 200 true quack`. The POST body must be `{ message: <non-empty string> }`; the route echoes the trimmed value as `data.message`. The app provisions the new Prisma user on first use even without a webhook. Sign out and confirm the GET returns 401 again. Repeat on `bun run dev` to check the development flow.

### S3 presigned PUT

1. Set `AWS_REGION` and `AWS_S3_BUCKET` in `.env.local` to a disposable bucket and configure an AWS principal allowed to `PutObject` to `bun-pilot/*`. For a profile supplying temporary credentials, use the AWS SDK's default credential chain instead of setting explicit keys in the app config.
2. From the repo root, call the actual signing helper and upload a PNG with the signed content type. The command prints only the object key, not the signed URL:

   ```bash
   bun --env-file=.env.local --conditions=react-server -e '
   import assert from "node:assert/strict";
   import sharp from "sharp";
   import { createPresignedUploadUrl } from "./src/lib/s3";
   const contentType = "image/png";
   const body = await sharp({ create: { width: 32, height: 32, channels: 3, background: "blue" } }).png().toBuffer();
   const { url, key } = await createPresignedUploadUrl({ prefix: "bun-pilot", contentType });
   const response = await fetch(url, { method: "PUT", headers: { "Content-Type": contentType }, body, signal: AbortSignal.timeout(15000) });
   assert.equal(response.status, 200);
   console.log(`PUT 200: ${key}`);
   '
   ```

3. Confirm the returned key exists under `bun-pilot/` in the S3 console with content type `image/png`, then delete the test object. There is no app upload route yet; this checks signing and uploading, not browser CORS.

### SendGrid sandbox

`sendEmail` has no sandbox option, so do not call it for this check. Use the same `@sendgrid/mail` SDK directly with sandbox enabled. Set `SENDGRID_API_KEY` (Mail Send permission) and `SENDGRID_FROM_EMAIL` (verified sender) in `.env.local`, then run:

```bash
bun --env-file=.env.local -e '
import assert from "node:assert/strict";
import mail from "@sendgrid/mail";
const { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL } = process.env;
assert.ok(SENDGRID_API_KEY && SENDGRID_FROM_EMAIL, "Configure the sandbox sender and API key");
mail.setApiKey(SENDGRID_API_KEY);
mail.setTimeout(15000);
const [{ statusCode }] = await mail.send({
  from: SENDGRID_FROM_EMAIL,
  to: SENDGRID_FROM_EMAIL,
  subject: "Bun runtime pilot",
  text: "Sandbox validation only; do not deliver.",
  mailSettings: { sandboxMode: { enable: true } },
});
assert.equal(statusCode, 200);
console.log("Sandbox send accepted (HTTP 200); no mail delivered");
'
```

Expect HTTP 200 and no delivered email. Record the outcome without including request headers or credentials.

## Rollback

1. Use Node 26 from `.nvmrc`. Restore `dev`, `build`, and `start` in `package.json` to `next dev`, `next build`, and `next start`. Remove `--bun` from the Prisma CLI scripts so they use `bunx prisma …` with the CLI's Node shebang. Keep Bun for installing dependencies, running scripts, seeding, and Vitest.
2. In the same change, remove the [runtime guards](#runtime-regression-check). They fail on purpose once the scripts run on Node. Delete `src/test/runtime-scripts.test.ts`, `scripts/check-bun-runtime.sh` and the `check:bun-runtime` script, plus the CI step if it was added.
3. Rebuild with `bun run build` and restart with `bun run start`. `npx next build` is the explicit Node fallback check. Once S8 is available, use its `node-runner` image target for production rollback.

No application code was changed. `git grep -n 'Bun\.' -- src prisma` found no Bun-only API use.
