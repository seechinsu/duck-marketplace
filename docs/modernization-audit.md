# Duck Marketplace - Modernization Audit

| Field | Value |
|-------|-------|
| Date | 2026-11-29 |
| Baseline | commit 5b7616e on master |
| How it was produced | Six research scouts (architecture, tooling/infra, security/correctness, Next/React upgrade, Prisma/Clerk/backend libs, styling/lint/test toolchain), plus a Bun evaluation. Target versions were checked against the npm registry on 2026-11-29. |
| Status | Plan approved; work proceeds one PR per step (section 9). |

IDs in this document are stable so later PRs can reference them: decisions (1-8), defects (D1..), tooling issues (T1..), architecture items (R1..), steps (S0..).

## Contents

1. Summary
2. Decisions log
3. Target versions
4. Upgrade notes by area
5. Defects
6. Tooling and infrastructure issues
7. Architecture and organization opportunities
8. Bun evaluation
9. Execution plan
10. Open items
- Appendix A: key sources

## 1. Summary

Duck Marketplace is an early-stage duck marketplace of about 1.9k LOC: Next.js 14.2.30 App Router + TypeScript, React 18.3.1, Prisma 5.22 / PostgreSQL 15, Clerk @clerk/nextjs 6.22, Tailwind 3.4.17 + shadcn/ui (new-york), graphql-yoga 3.9, pnpm (lockfile v9, unpinned), and Docker on node:18. Most code is scaffolding. Lint, tests and CI are non-functional. Everything after the initial commit has been infra/CI; src/ and prisma/ are unchanged since the initial commit.

- The whole stack is one to two majors behind (Next 14 -> 16, React 18 -> 19, Prisma 5 -> 7, Tailwind 3 -> 4, ESLint 8 -> 10). The runtime moves from EOL Node 18 to Bun 1.4.5 (Node 26 LTS as fallback), and hosting moves to AWS ECS.
- Lint, tests and CI do not work: ESLint config is unusable, Jest is configured twice with a missing preset, and the required `test` job only echoes "no tests yet".
- The product API and data model have serious defects: unauthenticated product creation with a hard-coded seller, truthiness-only validation, unchecked pagination, no Clerk identity column on User, and cascade deletes that erase order history.
- The Docker image runs the dev server as root on an EOL Node 18 base, and Compose uses fixed credentials with Postgres published on all interfaces.
- The fix is a 14-step plan (S0..S13), one PR each, organized in seven waves so independent steps run in parallel (section 9). The Bun runtime switch (S13) is gated by an exact-stack pilot.

## 2. Decisions log

Owner decisions, 2026-11-29.

| # | Topic | Decision |
|---|-------|----------|
| 1 | GraphQL (graphql-yoga) | KEEP and upgrade to 6.1.1. Harden it: graphiql off and introspection disabled in production; export GET/POST/OPTIONS. |
| 2 | S3 and SendGrid helpers | KEEP and upgrade (@sendgrid/mail 8.1.6; @aws-sdk/client-s3 latest v3 + @aws-sdk/s3-request-presigner for presigned uploads). Lazy client creation with validated env. |
| 3 | Identity | Clerk is the ONLY identity. Add a unique clerkId to User, drop User.password plus bcryptjs/jsonwebtoken, sync users via a verified Clerk webhook (verifyWebhook, idempotent upserts for user.created/updated/deleted), roles via Clerk publicMetadata checked server-side. |
| 4 | Runtime and hosting | Production runs on the Bun 1.4.5 runtime (decision 5), hosted on AWS ECS; Vercel is no longer used. Node 26 LTS (26.13.1; Active LTS since 2026-10-28, EOL 2029-04-30) is kept as the fallback runtime and for tooling that needs Node. |
| 5 | Bun adoption | Scope C (section 8): Bun is the package manager, script runner and runtime in dev and production. It arrives in stages: S0 moves installs and scripts to Bun; S13 moves Next onto the Bun runtime after Next 16 (S2), gated by an exact-stack pilot. Lint/format stays ESLint 10 + Prettier (`bun lint` is canary-only). The test runner is settled in S7; the recommendation is Vitest executed on Node 26, because Vitest on the Bun runtime is not yet reliable for this stack. |
| 6 | Tailwind | Upgrade to v4 (accepted browser floor: Safari 16.4+, Chrome 111+, Firefox 128+). |
| 7 | Playwright E2E | Deferred. |
| 8 | Delivery | One PR per step (section 9). CI must be green before each merge. |

## 3. Target versions

Checked against the npm registry on 2026-11-29.

| Area | Current | Target | Notes |
|------|---------|--------|-------|
| Runtime | Node 18 in Docker (EOL 2025-04-30) | Bun 1.4.5 (released 2026-11-19); Node 26.13.1 as fallback | Next 16 needs Node >=20.9; Prisma 7.10.1 engines ^20.19 / ^22.12 / >=24; Node 25+ no longer bundles Corepack. |
| Package manager | pnpm, unpinned global (lockfile v9) | Bun 1.4.5 (`bun.lock`, `packageManager: bun@1.4.5`) | `bun install` migrates `pnpm-lock.yaml` once; pnpm is removed. |
| next | 14.2.30 | 16.4.6 | Go through 15. |
| react / react-dom | 18.3.1 | 19.3.1 | |
| @types/react / @types/react-dom | 18 | 19.3.3 / 19.3.0 | |
| eslint-config-next | 14.0.4 (mismatched) | 16.4.6 | |
| @clerk/nextjs | 6.22.0 | 7.10.10 | Peer next ^15.2.8 or ^16.0.10, so it must come after the Next upgrade. |
| prisma / @prisma/client | 5.22.0 | 7.10.1 (pinned) | Plus @prisma/adapter-pg 7.10.1 and pg. |
| tailwindcss | 3.4.17 | 4.3.5 | Plus @tailwindcss/postcss 4.3.5; drop autoprefixer. |
| shadcn CLI | (n/a) | 4.23.1 | tw-animate-css 1.4.0 replaces tailwindcss-animate. |
| eslint | 8.57.1 | 10.16.0 | Plus typescript-eslint 8.74.0 and eslint-config-prettier 10.1.9. |
| prettier | 3.x | 3.10.1 | Plus prettier-plugin-tailwindcss 0.8.1. |
| typescript | 5.8.3 | 6.0.x line for now | TS 7.0.2 (native) is stable but lacks the compiler API that typescript-eslint needs. |
| zod | 3.25 (unused) | 4.6.7 | |
| react-hook-form / @hookform/resolvers | 7.58 / 3.3 (unused) | 7.92.0 / 7.0.9 | |
| graphql-yoga | 3.9.1 | 6.1.1 | Needs Node >=22.15. |
| @sendgrid/mail | 7.7.0 | 8.1.6 | |
| @aws-sdk/client-s3 | 3.832 | 3.1179.0 | Plus @aws-sdk/s3-request-presigner 3.1179.0. |
| @headlessui/react | 1.7 (unused) | remove | |
| lucide-react / @heroicons/react | 0.518 (unused) / 2.0 (used) | consolidate on lucide-react 1.83.0 | shadcn's configured icon library. |
| @t3-oss/env-nextjs | (none) | 0.13.11 | Validated env module with zod 4. |
| Unit tests | Jest 29 (broken) | Vitest 5.1.2 run on Bun (bun test is the alternative; settled in S7) | |
| Playwright | (none) | deferred (1.65.1 when adopted) | |

### Version traps

- The `prisma` CLI's npm `latest` dist-tag points to 8.0.0-rc.36 (a release candidate); 7.10.1 is tagged `prev`. Always install `prisma@7.10.1` explicitly. Prisma 8 replaces @prisma/client entirely; treat it as a separate future migration after GA.
- @clerk/nextjs 7 will not install against Next 14 (peer range starts at 15.2.8).
- Node 25+ no longer ships Corepack: CI and Docker must install the package manager explicitly.
- graphql-yoga 6 requires Node >=22.15 (fine on Node 26).
- TypeScript 7 lacks the compiler API; typescript-eslint needs TS 6. Stay on TS 6.x for now.
- Bun only runs dependency lifecycle scripts for its default trusted list (1.4.5 includes prisma, @prisma/client, @prisma/engines). A custom `trustedDependencies` array replaces that list instead of extending it.
- `bun install --frozen-lockfile` migrates `pnpm-lock.yaml` in memory only. Run a plain `bun install` once and commit `bun.lock`.
- Tailwind 4 drops support for older browsers (the floor was accepted).

## 4. Upgrade notes by area

### 4.1 Next 14 -> 15 -> 16.4.6

- Request APIs are async: params, searchParams, cookies(), headers() return Promises; Next 16 removes sync access. request.nextUrl.searchParams and request.json() are unchanged.
- Caching: fetch and GET route handlers are no longer cached by default.
- middleware.ts -> proxy.ts (Node runtime only). Clerk documents proxy.ts with clerkMiddleware(); the matcher is unchanged.
- `next lint` is removed: use `eslint .`; next build no longer lints.
- Turbopack is the default for dev and build.
- images.domains -> images.remotePatterns; local-IP optimization is blocked by default.
- AMP and runtime config are removed.
- next.config.js (CJS) is still supported.
- cacheComponents ('use cache') is opt-in; do NOT enable it as part of the upgrade.
- React Compiler is optional.
- Codemods (via bunx). The upgrade codemod does not run every migration, so run the specific ones as well:
  - `bunx @next/codemod@canary upgrade 15 --yes`
  - `bunx @next/codemod@canary next-async-request-api .`
  - `bunx @next/codemod@canary upgrade 16.4.6 --yes`
  - `bunx @next/codemod@canary middleware-to-proxy .`
  - `bunx @next/codemod@canary next-lint-to-eslint-cli .`

### 4.2 React 19

- forwardRef still works (ref is now a prop).
- useFormState -> useActionState.
- Legacy APIs removed: ReactDOM.render, string refs, propTypes/defaultProps on function components.
- The global JSX namespace becomes React.JSX; useRef requires an argument.
- Codemods:
  - `codemod@latest react/19/migration-recipe`
  - `types-react-codemod@latest preset-19 .`

### 4.3 Clerk 7 (Core 3)

- Run `@clerk/upgrade`.
- SignedIn / SignedOut / Protect -> Show; afterSignInUrl -> fallbackRedirectUrl; appearance.layout -> appearance.options; ClerkProvider must sit inside <body>.
- auth() is already async in v6.
- clerkMiddleware() does not protect routes by default: use createRouteMatcher + auth.protect(), and always authorize again inside handlers.
- Keep the webhook route public.

### 4.4 Prisma 7

- Generator `provider = "prisma-client"` with a required `output`; imports move to the generated path. ESM.
- Driver adapter required: @prisma/adapter-pg + pg. Root prisma.config.ts holds the schema path, datasource URL and `migrations.seed`; load env explicitly with `import 'dotenv/config'`.
- No auto-generate after db push / migrate dev; no auto-seed. Run `prisma generate` and `prisma db seed` explicitly.
- pg pool connection timeout defaults to 0 (no timeout): set one.
- Decimal is still Decimal.js.
- Keep the globalThis singleton.
- Team workflow: commit migrations, `migrate dev` locally, `migrate deploy` in CI/CD. Baseline the existing DB first because no migrations exist today.

### 4.5 Tailwind 4 + shadcn

- `npx @tailwindcss/upgrade` (Node 20+) moves the config into CSS (`@import "tailwindcss"`, `@theme`, `@custom-variant dark`); PostCSS uses @tailwindcss/postcss; autoprefixer is removed; utility defaults change (shadow-sm, ring, border color).
- shadcn: regenerate button/card/input with `shadcn@latest add button card input --overwrite`; tw-animate-css; OKLCH tokens; no forwardRef (needs React 19, so this comes after the React upgrade); components.json tailwind.config "" and css "src/app/globals.css".
- Optional: `shadcn migrate radix` to the unified radix-ui package.

### 4.6 ESLint 10 + Prettier

- Flat config (eslint.config.mjs) with eslint-config-next/core-web-vitals + eslint-config-next/typescript + eslint-config-prettier/flat + globalIgnores.
- Drop Airbnb (no flat-config support; peers ESLint 7/8 only) and plugin:prettier.
- Single prettier.config.mjs with prettier-plugin-tailwindcss (tailwindStylesheet ./src/app/globals.css; tailwindFunctions cn, cva).
- Scripts: lint, lint:fix, format, format:check, `typecheck` = `next typegen && tsc --noEmit`.

### 4.7 Zod 4

- `error` replaces required_error / invalid_type_error / errorMap; `.issues` replaces `.errors`; z.email() is preferred (z.string().email() is deprecated); `.default()` semantics change (`.prefault()`).
- @hookform/resolvers 7 supports zod 4.

### 4.8 graphql-yoga 6

- Node >=22.15; logger -> log; some @graphql-tools re-exports removed.
- App Router: createYoga in app/api/graphql/route.ts exporting GET/POST/OPTIONS; graphiql: false plus useDisableIntrospection() in production.

### 4.9 SendGrid 8 / S3

- SendGrid 8 is a drop-in (old Node versions dropped).
- S3 stays on SDK v3. For uploads: the server authenticates, chooses the key, and signs a PutObjectCommand with getSignedUrl (short expiry, fixed content type); the browser PUTs directly; configure bucket CORS.

### 4.10 Env

- @t3-oss/env-nextjs 0.13.11 with separate server and client schemas and explicit runtimeEnv; import it from next.config to validate at build time.

## 5. Defects

| ID | Severity | Location | Finding | Fix | Step |
|----|----------|----------|---------|-----|------|
| D1 | High | src/app/api/products/route.ts:76-90 | POST /api/products is unauthenticated; `const sellerId = 'temp-seller-id'` (TODO at line 89). Creation fails the FK today; if the ID existed, anyone could create products attributed to it. | Require a Clerk session, resolve the DB user by clerkId, enforce the SELLER/ADMIN role, derive sellerId server-side. | S11 (done) |
| D2 | High | route.ts:78-103 | Truthiness-only validation: parseFloat("12oops") -> 12; negative price/stock accepted; price 0 rejected; arbitrary `images`/`stock` types reach Prisma. | zod schema (finite positive price, non-negative integer stock, URL images), 400 with field errors, 409 for duplicate sku/slug. | S11 (done) |
| D3 | High | route.ts:9-11, 47-49 | Pagination uses unchecked parseInt with no max limit: NaN -> 500; huge limit -> unbounded query; unbounded search string. orderBy is fixed (not injectable). | Validate page/limit as positive ints, cap limit, bound search length, typed Prisma where (no any). | S11 (done) |
| D4 | High | prisma/schema.prisma:13-21 | User has `password` but no Clerk identity column, so a Clerk session cannot be mapped to a seller or role. bcryptjs/jsonwebtoken and seed passwords belong to an auth model that does not exist. | clerkId @unique, drop password, Clerk webhook sync (decision 3). | S9 |
| D5 | High | schema.prisma:63,65,83,97,99,113,115,134,145,147 | Every relation is onDelete: Cascade: deleting a user deletes their orders; deleting a product or category deletes order items, erasing purchase history. | Restrict deletes of referenced users/products/categories or soft-delete; snapshot product name and price on OrderItem. | S10 |
| D6 | Medium | src/app/products/page.tsx:18-27, 62-67, 164-190 | The products page ignores searchParams: findMany with no where/skip/take loads every product incl. inactive ones, every review and the full seller row (incl. the password hash, server-side only). The search box has no form; pagination is plain <a> links to a page that never paginates. | Validated searchParams -> filtered, paginated query with narrow select; working search form; <Link> + URLSearchParams. | S11 (done) |
| D7 | Medium | route.ts:58-66,115; src/types/index.ts:21-60 | Prisma Decimal/Date returned raw via NextResponse.json (Decimal serializes as a string, Date as ISO) while types/index.ts declares price: number and Date: a broken API contract. | Explicit DTOs: money as a decimal string, dates as ISO strings. | S11 (done) |
| D8 | Medium | src/app/page.tsx:11-14; src/app/products/page.tsx:14-15 | auth()/currentUser() results are unused on public pages: forces dynamic rendering plus a Clerk API call per request. | Remove; make catalog rendering/caching intentional. | S12 (done) |
| D9 | Medium | products/page.tsx:93,102; src/components/ProductCard.tsx:29,41; src/app/page.tsx:143-146, 205-222; products/page.tsx:148-153; ProductCard.tsx:85-90; src/app/dashboard/page.tsx:94-99 | Dead links: /product/[slug], /category/[slug], and 8 footer pages (/about /contact /help /shipping /returns /blog /newsletter /social) have no routes. Add to Cart / View Orders / Manage Profile buttons do nothing. | Build the routes or remove links; hide inert controls until flows exist. | S12 (done) |
| D10 | Medium | schema.prisma (models Product, Order, OrderItem, Address, WishlistItem) | No @@index: Product.sellerId/categoryId and the isActive+createdAt list path, Order.userId/status, OrderItem.orderId/productId, Address.userId, WishlistItem.productId are unindexed. | Add indexes matched to query patterns; check with EXPLAIN. | S10 |
| D11 | Medium | schema.prisma:52 (price), 54 (stock), 106 (Review.rating) | No DB constraints: price>=0, stock>=0, rating 1-5. | Boundary validation plus CHECK constraints in a migration. | S10 |
| D12 | High | Dockerfile:1-2, 10-11, 23-25 | Image is node:18-bullseye (EOL), installs unpinned pnpm, runs `pnpm run dev` (dev server) as root in a single stage. | Multi-stage build on oven/bun 1.4.5 (Debian/glibc), Bun runtime, non-root, ECS-ready (section 8.3); a Node 26 runner stage stays as the fallback. | S8 |
| D13 | Medium | docker-compose.yml:9-16, 42-48; env.example:12-14; README.md:387-391 | Fixed POSTGRES_PASSWORD and 5432 published on all interfaces; no healthchecks (depends_on without health); unused NEXTAUTH_* / JWT_SECRET; README says Compose reads .env.local but Compose interpolates from .env. | Secrets from env file, bind 127.0.0.1, healthchecks + depends_on condition, remove stale vars, document --env-file. | S8 |
| D14 | Medium | src/app/api/protected/route.ts:27-49 | POST parses JSON with no try/catch and echoes arbitrary input back. | Validate or remove the demo endpoint; 400 on malformed JSON. | S11 (done) |
| D15 | Low | src/lib/s3.ts:3-28; src/lib/sendgrid.ts:1-23 | Missing credentials silently become ''; caller-controlled S3 Key/ContentType; email HTML sent unescaped (no callers yet; no public ACL is set). | Validated env, lazy clients, server-generated keys, size/type limits, escaped templates. | S6 |
| D16 | Low | src/app/api/graphql/route.ts:5-16; src/graphql/schema.ts:4-15 | Public GraphQL endpoint with no explicit graphiql/introspection policy (schema only exposes Query.hello today). | graphiql false + useDisableIntrospection in prod; auth in context before adding real resolvers. | S6 |
| D17 | Low | prisma/seed.ts:9-46 | Seed creates known passwords (admin123/seller123/user123) for users who have no Clerk accounts; not transactional; `update: {}` leaves stale rows. | Rework the seed for the clerkId model; dev-only; idempotent updates. | S9 |
| D18 | Low | src/app/page.tsx:31-35; products/page.tsx:62-67, 113-127, 57/103 | Accessibility: search inputs have no labels; star ratings are not announced to screen readers; heading level skips h2. | Labels (sr-only), "Rated X out of 5 from N reviews", aria-hidden stars, heading order. | S12 (done) |

## 6. Tooling and infrastructure issues

| ID | Location | Issue | Fix | Step |
|----|----------|-------|-----|------|
| T1 | eslint.config.js:1-42; package.json:35,39 | eslintrc-shaped object in a flat-config filename; extends airbnb-typescript, plugin:prettier/recommended; parser/plugin @typescript-eslint; none installed directly. eslint-config-next 14.0.4 does not match next 14.2.30. | Replace with an ESLint 10 flat config (section 4). | S2 |
| T2 | package.json:65-76; jest.config.js:1-11 | Jest configured twice (configs differ); preset ts-jest not installed; zero tests. | Remove Jest in S0; add the chosen runner in S7. | S0/S7 |
| T3 | .github/workflows/pr-checks.yml:15-20 | The required `test` job only checks .cmddeck/ci-fail then echoes "no tests yet": no install, lint, typecheck or build. | Real CI in S0, keeping job name `test` and the ci-fail step. | S0 |
| T4 | .gitignore:39-40 | prisma/migrations is gitignored; setup uses db push. | Un-ignore; commit a baseline migration. | S0 |
| T5 | package.json:28-30, 34-35, 40, 45, 47 | Build tools in dependencies (@types/*, eslint, eslint-config-next, postcss, tailwindcss, typescript). | Move to devDependencies. | S0 |
| T6 | package.json:22, 24, 37, 43, 48, 53, 38 | Unused: @headlessui/react, @hookform/resolvers, jsonwebtoken (+@types/jsonwebtoken), react-hook-form, zod (zod returns in S11); lucide-react unused while components.json says lucide and @heroicons/react is imported in 4 files (3 pages + ProductCard). | Remove headlessui/jsonwebtoken in S0; consolidate icons in S5. | S0/S5 |
| T7 | package.json; Dockerfile:10-11 | No engines, packageManager or .nvmrc; Docker installs unpinned pnpm. | Pin Bun 1.4.5 (`packageManager`, setup-bun, Docker tag) and Node 26 (`.nvmrc`, `engines`) for the fallback and tooling. | S0 |
| T8 | .prettierrc:1-7; package.json:77-83 | Identical Prettier config in two places. | Single prettier.config.mjs. | S2 |
| T9 | tsconfig.json:3-4, 21-27; .gitignore:37 | target es5 / lib es6; redundant path aliases; next-env.d.ts ignored and absent. | Modern target, single @/* alias, let Next generate next-env.d.ts. | S1/S2 |
| T10 | next.config.js:3-5 | images.domains (deprecated); no output: 'standalone'. | remotePatterns (S2); standalone (S8). | S2/S8 |
| T11 | components.json:18; tailwind.config.ts:3-9 | hooks alias points to nonexistent src/hooks; content globs include src/pages. | Fixed by the Tailwind 4/shadcn migration. | S5 |
| T12 | package.json:17; README.md:452 | `format` = prettier --write . and the README tells contributors to run it. | Add format:check for CI and docs. | S2 |
| T13 | README.md:20, 29, 34-35, 290-294, 395-404, 437-444, 455-457 | README claims Jest tests, RHF+Zod, Airbnb lint, an api/auth route, docker-compose.prod.yml and an MIT license; none exist. | Rewrite the README to match reality. | S12 (done) |
| T14 | repo root | Missing .editorconfig, dependency-update bot config, CODEOWNERS, PR template, LICENSE. | Add Dependabot (npm + github-actions, weekly) in S0; the rest in S12 as desired. | S0 (Dependabot done); optional hygiene open |

## 7. Architecture and organization opportunities

- **R1** Delete public demo routes src/app/{test,simple-test,styling-test} and src/components/StyleTest.tsx. (S0)
- **R2** Dead code: src/lib/clerk.ts (3 exports, 0 importers); ProductCard has 0 importers and diverges from the inline card in products/page.tsx:89-155 (the inline card uses the first review's rating; ProductCard averages at ProductCard.tsx:23-25); unused ui exports (Card*, Input, buttonVariants); Button imported but unused in src/app/page.tsx:8; src/types/index.ts has 0 importers. (S0 for clerk.ts and demos; S12 for card consolidation, done)
- **R3** Feature-oriented server layer: src/features/products/{queries.ts, dto.ts, schemas.ts, actions.ts, components/} guarded with `import 'server-only'`; one listing query shared by the RSC page and the REST handler; narrow `select` shapes; Decimal -> string at the boundary. app/ keeps only route files. (S11, done)
- **R4** Replace hand-written src/types/index.ts with Prisma payload types (server) plus explicit DTOs (client/JSON); ApiResponse defaults to `any`; PaginationResponse does not match the actual `{ products, pagination }` shape. (S11, done)
- **R5** Mutations: Server Actions + zod for in-app forms; REST only for external consumers (GraphQL kept per decision 1); one shared error/response helper with consistent status codes. (S11, done)
- **R6** Validated env module (@t3-oss/env-nextjs + zod 4) replacing scattered process.env reads (src/lib/db.ts:9, src/lib/s3.ts:4,6-7,12, src/lib/sendgrid.ts:3,18). (S6)
- **R7** Next conventions: per-route metadata (only the root has metadata, src/app/layout.tsx:8-11); add loading.tsx / error.tsx / not-found.tsx where needed; route groups only where layouts differ; private _components folders for route-only UI; remove the duplicate Inter declaration in src/app/globals.css:34-36. (S12, done)
- **R8** Decompose oversized pages (src/app/page.tsx 235 lines, products/page.tsx 203, dashboard/page.tsx 137) into server sections; keep client islands minimal (AuthStatus is the only client component today). (S12; home and products done, dashboard not decomposed)
- **R9** Keep the Prisma globalThis singleton; adapt it to the Prisma 7 adapter (cache the adapter and client at module scope). (S4)

## 8. Bun evaluation

**Decision (owner, 2026-11-29): scope C.** Bun is the full runtime in dev and production, and hosting moves to AWS ECS (no Vercel). The research recommended the more conservative scope A; the findings below are kept so the plan's risk gates are traceable. Section 8.3 is the plan for scope C.

### 8.1 Findings (checked 2026-11-29)

- **Version:** the latest stable Bun is 1.4.5, a security release from 2026-11-19 (confirmed on npm). Bun 1.4 reports a 97% pass rate on Node test suites ported for core modules (http, fs, timers, stream). Bun states it is not 100% Node-compatible.
- **Lockfile:** the text `bun.lock` has been the default since Bun 1.2. `bun install` auto-migrates `pnpm-lock.yaml` (v7-v9) when no `bun.lock` exists. `--frozen-lockfile` only migrates in memory, so run `bun install` (or `bun pm migrate`) once and commit `bun.lock`.
- **Lifecycle scripts:** Bun only runs dependency scripts for its default trusted list, which in 1.4.5 includes `prisma`, `@prisma/client` and `@prisma/engines`. A custom `trustedDependencies` array **replaces** that list rather than extending it. Prisma 7 client generation is still an explicit `prisma generate`.
- **Version pinning:** Bun does not check `engines`, and Corepack does not manage Bun. `packageManager: "bun@1.4.5"` is read by `oven-sh/setup-bun` in CI, not enforced locally.
- **Vendor docs:** Next.js documents Bun for install and test commands, which is a workflow mention, not runtime certification. Prisma 7 has an official Bun guide (`bun add`, `bunx`, seed `bun run prisma/seed.ts`). Clerk's CLI recognizes Bun, but Clerk does not certify the Bun runtime.
- **Runtime:** Bun documents `bun --bun next dev|build|start`, and Bun 1.4 reports working Next 16 builds with Turbopack. Next 16's self-hosting and standalone docs use Node (`node server.js`); a standalone `server.js` run by Bun is not documented by Next. Vercel's Bun runtime is Beta, which no longer matters because hosting is ECS. The Next 16 proxy, which Clerk uses, must use Next's server ("nodejs") runtime rather than Edge. Under `bun --bun` that server runtime is executed by Bun, so it is not a blocker, but Clerk does not certify Bun.
- **Open runtime issues:**
  - vercel/next.js#99755: false `CLIENT_HOOK_DYNAMIC` errors under Bun; fix PR #100944 is open.
  - oven-sh/bun#40223: AsyncLocalStorage context is lost in `unhandledRejection` handlers.
  - oven-sh/bun#25656: intermittent missing standalone `server.js` in Docker builds.
- **bun test:** supports happy-dom/jsdom, Testing Library, jest-dom, LCOV coverage and module mocks. However, it is not fully Jest-compatible, it runs tests on Bun rather than the Node production runtime, and Next's testing docs cover only Vitest and Jest. Vitest itself runs under Bun if needed.
- **Built-in tooling:** `bun check` (type-check with TypeScript 7 semantics) and `bun fmt` (Prettier-compatible output) are in stable 1.4.5. `bun lint` is canary-only. This does not change the ESLint 10 + Prettier choice. Keep `tsc --noEmit` on TS 6 until `bun check` is shown to match.

### 8.2 Scope options

| Scope | What changes | Risk | Verdict |
|-------|--------------|------|---------|
| A. Bun package manager + script runner, Node 26 runtime | `pnpm-lock.yaml` -> `bun.lock`; `packageManager: bun@1.4.5`; setup-bun in CI; `bun install`/`bun run`/`bunx`; seed via Bun (drop tsx); Next, tests and Docker runtime stay on Node 26. | Low-medium (one-time lockfile re-resolution; lifecycle-script policy) | Research recommendation |
| B. A + `bun test` instead of Vitest | Remove Vitest; add a Bun test preload (happy-dom, jest-dom), alias and `next/navigation` mock setup. | Medium (no Next.js docs; partial Jest compatibility) | Not chosen; still an option in S7 |
| C. Full Bun runtime (dev + prod) | A + `--bun` scripts, Bun runtime image/entrypoint, runtime-specific CI, rollback plan. | High (open ALS and standalone-output issues; no Clerk/SendGrid certification on Bun) | **Chosen**, delivered in stages with a pilot gate (8.3) |

### 8.3 Plan for scope C on AWS ECS

**Stage 1 - S0: Bun as package manager and script runner (Next stays on Node 14.2 for now)**
- Run `bun install` once to migrate the lockfile; commit `bun.lock` and delete `pnpm-lock.yaml`.
- Add `packageManager: "bun@1.4.5"`, plus `engines.node: ">=26 <27"` and `.nvmrc` (26.13.1) for the fallback runtime and Node-only tooling.
- All scripts run through `bun run`. Next scripts stay plain `next dev/build/start` until S13.
- Seed with `bun prisma/seed.ts` and drop `tsx`. Update the AGENTS.md and README commands from pnpm to bun.
- CI `test` job, with the `.cmddeck/ci-fail` step first:
  - Setup: `oven-sh/setup-bun@v2` (1.4.5) + `actions/setup-node` (26), and cache `~/.bun/install/cache` keyed on `bun.lock`.
  - Steps: `bun install --frozen-lockfile` -> `bunx prisma generate` -> `bun run typecheck` -> `bun run build`. Lint joins in S2 and tests in S7.

**Stage 2 - S13: Next on the Bun runtime (after S2, Next 16.4.6)**
- Scripts become `bun --bun next dev|build|start`, and the Prisma CLI runs via `bunx --bun prisma`. S4 sets the seed in prisma.config.ts to `bun run prisma/seed.ts` and keeps `import 'dotenv/config'`, which is harmless under Bun.
- **Pilot gate.** All of these must pass on Bun before S13 merges:
  - Clerk sign-in/sign-up and proxy route protection.
  - Protected API returns 401 and 200 as expected.
  - Prisma reads with relations, and a write inside a transaction.
  - RSC streaming with Suspense.
  - A graphql-yoga 6 query.
  - An S3 presigned upload.
  - A SendGrid send in sandbox mode.
  - next/image optimization (sharp under Bun).
  - Repeated production builds that reliably produce `.next/standalone/server.js` (oven-sh/bun#25656).
  - No `CLIENT_HOOK_DYNAMIC` noise (vercel/next.js#99755), or the noise is shown to be harmless and documented.
- CI: the required `test` job builds and tests on Bun. A non-required `node-fallback` job runs `next build` on Node 26 so the rollback path stays green.
- Rollback: revert the `--bun` script flags and switch S8 to its Node runner target. Application code does not use Bun-only APIs (`Bun.*`) unless a later decision allows it.

**Stage 3 - S8: production image for ECS (after S13)**
- Multi-stage build on `oven/bun:1.4.5` (Debian/glibc) for install, build and runtime. Never mix Alpine/musl with glibc: the build traces platform-specific native dependencies such as `sharp`.
- `Dockerfile.prod` runs the standalone output on Bun (`bun server.js`). The build fails fast if `.next/standalone/server.js` is missing.
- Non-root user, `HOSTNAME=0.0.0.0`, `PORT=3000`.
- ECS readiness:
  - `/api/health` for container and ALB liveness checks; `/api/health?ready=1` probes database readiness.
  - Graceful SIGTERM shutdown within the ECS stop timeout.
  - Logs to stdout/stderr for CloudWatch.
  - Secrets injected as env from Secrets Manager/SSM through the task definition, never baked into the image.
  - `NEXT_PUBLIC_*` values are inlined at build time. Build one image per environment (section 10).
  - Build for the chosen Fargate architecture (linux/amd64 or linux/arm64).
- Keep a `node-runner` target on `node:26-bookworm-slim` as the fallback image. Compose (D13) still uses the separate development image. See [Deploy to ECS](deploy-ecs.md) for the image and migration task instructions.

**Tests - S7:** run Vitest 5 on Bun (`bunx --bun vitest run`) for parity with the production runtime. Switch to `bun test` only if Vitest-on-Bun proves unreliable.

**Not in this plan:** the ECS deployment pipeline itself (ECR repository, task definition and service, IaC, deploy workflow). See section 10.

Sources:
- Bun: [v1.4.5 release](https://github.com/oven-sh/bun/releases/tag/bun-v1.4.5), [lockfile](https://bun.com/docs/pm/lockfile), [install / pnpm migration](https://bun.com/docs/pm/cli/install), [lifecycle scripts](https://bun.com/docs/pm/lifecycle), [Next.js guide](https://bun.com/docs/guides/ecosystem/nextjs), [setup-bun](https://github.com/oven-sh/setup-bun)
- Other vendors: [Prisma v7 Bun guide](https://www.prisma.io/docs/guides/v7/runtimes/bun), [Vercel Bun runtime](https://vercel.com/docs/functions/runtimes/bun)

## 9. Execution plan

### 9.1 Steps

One PR per step.

| ID | Scope | Depends on | Wave |
|----|-------|------------|------|
| S0 Baseline | Bun 1.4.5 as package manager and script runner (`bun.lock` replaces `pnpm-lock.yaml`, `packageManager`), Node 26 pinned via engines/.nvmrc; seed via Bun (drop tsx); move build tools to devDependencies; remove @headlessui/react, jsonwebtoken(+types) and Jest; delete demo routes and lib/clerk.ts; un-ignore prisma/migrations and commit a baseline migration; real CI (bun install -> prisma generate -> typecheck -> build) keeping job `test` and the ci-fail step; Dependabot; AGENTS.md/README commands updated. | - | A |
| S1 Next 15 + React 19 | Codemods, async request APIs, React 19 types; tsconfig target. | S0 | B |
| S2 Next 16.4.6 + ESLint 10 + Prettier | proxy.ts, eslint CLI, remotePatterns, flat config, single Prettier config, format:check/typecheck scripts, lint in CI. | S1 | C |
| S3 Clerk 7 | @clerk/upgrade, Core 3 changes, createRouteMatcher. | S2 | D |
| S4 Prisma 7.10.1 | prisma-client generator, adapter-pg, prisma.config.ts, migrate workflow, seed command. | S0 | B |
| S5 Tailwind 4 + shadcn | Upgrade codemod, regenerate ui primitives, tw-animate-css, OKLCH, lucide-only icons. | S1 | C |
| S6 Integrations | graphql-yoga 6 (hardened), SendGrid 8, S3 v3 + presigner, env module. | S0 | B |
| S7 Unit test infra | Vitest 5 run on Bun (bun test as the fallback option), first tests on schemas/DTOs/utilities, test step in CI. | S0 (+S6 for env) | C |
| S8 Production Docker (ECS) | Multi-stage oven/bun 1.4.5 (Debian/glibc) image on the Bun runtime, non-root, health route, SIGTERM handling, env-injected secrets, Node 26 fallback target; compose hardening (section 8.3). | S13 | F |
| S9 Identity | clerkId, drop password/bcryptjs, webhook sync, roles via publicMetadata, seed rework. | S3, S4 | E |
| S10 Data integrity | Cascades -> restrict/soft-delete, OrderItem snapshots, indexes, CHECK constraints. | S4 | C |
| S11 Products domain | DAL + DTOs, zod, secured product creation, working search/pagination, protected route cleanup. | S9, S10 | F |
| S12 Organization and UX (done) | Feature folders, card consolidation, page decomposition, route conventions, dead links, a11y, README. | S11 | G |
| S13 Bun runtime | `bun --bun next dev/build/start`, `bunx --bun prisma`, pilot gate checks (section 8.3), non-required Node 26 fallback build in CI. | S2, S3, S4, S6 | E |

### 9.2 Parallel waves

| Wave | Steps | Notes |
|------|-------|-------|
| A | S0 | Alone. |
| B | S1, S4, S6 | In parallel. |
| C | S2, S5, S7, S10 | In parallel. |
| D | S3 | Clerk 7 needs Next 16 (S2). |
| E | S9, S13 | In parallel; the S13 pilot runs against the upgraded Clerk, Prisma and integrations. |
| F | S8, S11 | In parallel; the ECS image is built on the proven Bun runtime. |
| G | S12 | Last (done). |

### 9.3 Agent split

- Research scouts produce per-step specs (exact files, codemods, risks) before each wave.
- Engineers implement one step each in an isolated git worktree/branch.
- The orchestrator reviews, runs the checks and opens the PR.
- Within S0, independent file sets run as parallel engineers (Bun lockfile, toolchain and dependency hygiene; dead code; migrations baseline), then CI last.

### 9.4 PR conventions

- Branch per step under `agent/` (e.g. `agent/s0-baseline`). The repository ruleset only lets agents create `agent/*` branches.
- Every PR keeps the `test` job name and the .cmddeck/ci-fail check working and never commits .cmddeck/ci-fail.
- Parallel PRs that touch package.json rebase and regenerate `bun.lock` with `bun install` instead of hand-merging.
- Never merge soak-test-ci.
- No repo-wide `prettier --write` rewrites except in the deliberate formatting commit of S2.

## 10. Open items

- S13 pilot gate (section 8.3): [local Bun results](bun-pilot.md) passed for dev/build/start, Prisma relations and a transaction, GraphQL, anonymous authorization, Suspense streaming, sharp image optimization and three clean standalone builds. No `CLIENT_HOOK_DYNAMIC` was observed. The gate remains open pending live Clerk sign-in/sign-up and authenticated API/proxy checks, an S3 upload and a SendGrid sandbox send. The owner must also add the non-required `node-fallback` CI job from the S13 PR description. Keep Node 26 as the production fallback if a gate check fails.
- ECS deployment pipeline (ECR repository, task definition and service, IaC choice, GitHub Actions deploy, environments) is not yet scoped. S8 only makes the image ECS-ready.
- **Decided in S8:** build one image per environment because Next inlines `NEXT_PUBLIC_*` values at build time. Inject server secrets only at runtime. See [Deploy to ECS](deploy-ecs.md).
- CI secrets: next build and Clerk likely need NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY (and CLERK_SECRET_KEY for runtime tests) as repo secrets; not yet provided. Until then CI uses placeholder keys where the build allows.
- TypeScript 7 adoption is deferred until typescript-eslint supports it.
- Playwright is deferred (decision 7).
- Prisma 8 is deferred until GA.
- cacheComponents adoption is a separate decision after S2.

## Appendix A: key sources

- Next 15 upgrade: https://nextjs.org/docs/app/guides/upgrading/version-15
- Next 16 upgrade: https://nextjs.org/docs/app/guides/upgrading/version-16
- Next codemods: https://nextjs.org/docs/app/guides/upgrading/codemods
- Next ESLint: https://nextjs.org/docs/app/api-reference/config/eslint
- Next standalone output: https://nextjs.org/docs/app/api-reference/config/next-config-js/output
- React 19 upgrade: https://react.dev/blog/2024/04/25/react-19-upgrade-guide
- Prisma 7 upgrade: https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7
- Prisma release status: https://www.prisma.io/docs/orm/release-status
- Clerk Core 3: https://clerk.com/docs/guides/development/upgrading/upgrade-guides/core-3
- Clerk webhook sync: https://clerk.com/docs/guides/development/webhooks/syncing
- Tailwind upgrade: https://tailwindcss.com/docs/upgrade-guide
- shadcn Tailwind v4: https://ui.shadcn.com/docs/tailwind-v4
- ESLint migration: https://eslint.org/docs/latest/use/configure/migration-guide
- Zod 4 changelog: https://zod.dev/v4/changelog
- Yoga v5->v6: https://the-guild.dev/graphql/yoga-server/docs/migration/migration-from-yoga-v5
- AWS presigned URLs: https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/s3-presigned-urls.html
- T3 Env: https://env.t3.gg/docs/nextjs
- Node releases: https://nodejs.org/en/about/previous-releases
- Bun Next.js guide: https://bun.com/docs/guides/ecosystem/nextjs
- Bun lifecycle scripts: https://bun.com/docs/pm/lifecycle
- Prisma v7 on Bun: https://www.prisma.io/docs/guides/v7/runtimes/bun
