# PROJECT KNOWLEDGE BASE

**Updated:** 2026-12-05 (step S12 complete)

Modernization plan and findings: docs/modernization-audit.md

## OVERVIEW
Early-stage duck marketplace: Next.js 16 + React 19 App Router + TypeScript, Prisma 7 / PostgreSQL 15, Clerk v7 auth, Tailwind CSS 4 + shadcn/ui. Integration helpers (`s3`, `sendgrid`) and UI primitives remain mostly unwired scaffolding. Bun 1.4.5 is the package manager, script runner, and Next.js runtime; Node 26 is kept for unmodified tooling and rollback.

## STRUCTURE
```
duck-marketplace/
├── src/
│   ├── app/            # App Router; api/ = products, protected, graphql, health, webhooks/clerk
│   ├── components/     # site/ (SiteHeader, SiteFooter, InfoPageLayout), ui/ (shadcn), AuthStatus
│   ├── features/       # domain modules (products: schemas, dto, queries, mutations, actions, ProductCard)
│   ├── lib/            # db (Prisma singleton), auth/identity, http, slugify, s3, sendgrid, utils
│   ├── graphql/        # Yoga schema (only Query.hello, no DB access)
│   └── proxy.ts        # clerkMiddleware() (Next 16 proxy); excludes /api/health, protects /dashboard & /user-profile
├── prisma/             # schema.prisma + seed.ts + migrations/ (committed)
├── .cmddeck/           # CI/merger test tooling markers (see NOTES)
└── .github/workflows/pr-checks.yml
```

## WHERE TO LOOK
| Task | Location | Notes |
|------|----------|-------|
| DB access | `src/lib/db.ts` | import `{ prisma }` from `@/lib/db`; never `new PrismaClient()` in app code. Client is generated into `src/generated/prisma` (gitignored; run `bun run db:generate`); types import from `@/generated/prisma/client`. Seed is configured in `prisma.config.ts` |
| Data model | `prisma/schema.prisma` | 8 models; soft delete (`deletedAt`) on User/Product; history FKs Restrict; owned leaf rows Cascade; tables mapped plural (`@@map`) |
| Products domain | `src/features/products/` | `schemas.ts` (zod 4), `dto.ts`, `queries.ts` (`listProducts`, `getProductBySlug`), `mutations.ts` (`createProduct`, `requireProductSeller`), `actions.ts` (`createProductAction`), `components/ProductCard.tsx` (`ProductCard`, `RatingStars`) |
| REST API | `src/app/api/<name>/route.ts` | export `GET`/`POST`, use shared helpers in `src/lib/http.ts` (`jsonOk`, `jsonError`, `errorResponse`, `parseJsonBody`, `zodFieldErrors`) |
| Auth & sync (server) | `src/lib/auth/identity.ts`, `src/app/api/webhooks/clerk/route.ts` | `getCurrentUser()` provisions an active local Prisma user on first use; optional webhook syncs `user.created`/`updated`/`deleted`; `getLiveProfile()` and `hasRole(...roles)` read live Clerk `publicMetadata.role`. Cutover runbook: `docs/clerk-cutover.md` |
| Auth (client) | `src/components/AuthStatus.tsx` | Clerk sign-in/profile controls rendered inside `SiteHeader` (`'use client'`; `src/app/error.tsx` is also a client boundary) |
| Site chrome | `src/components/site/` | reusable server `SiteHeader`, `SiteFooter`, and `InfoPageLayout` used by `/`, `/not-found`, `/about`, `/contact`, `/help`, `/shipping`, `/returns`, `/products`, and `/product/[slug]` (`/dashboard` keeps its own header) |
| UI primitives | `src/components/ui/` | Tailwind 4 / React 19 shadcn primitives; CSS-first theme in `src/app/globals.css`; add via `bunx shadcn@latest add <name>` (new-york style) |
| Seed data | `prisma/seed.ts` | own PrismaClient (fine: runs outside Next); dev-only (throws when `NODE_ENV=production`); creates placeholder `seed_*` users |
| Env vars | `src/env.ts` | validated with zod; import `{ env }` from `@/env` in server code. Template: `env.example`; `prisma.config.ts` loads `.env` via `dotenv/config` (use `--env-file=.env.local` locally); Compose needs `--env-file .env.local` |

## CODE MAP
Route files are framework-discovered.

| Symbol | Type | Location | Role |
|--------|------|----------|------|
| `prisma` | const | `src/lib/db.ts` | Prisma singleton (`@prisma/adapter-pg`), cached on `globalThis` in dev |
| `cn` | fn | `src/lib/utils.ts` | clsx + tailwind-merge, used by ui primitives |
| `SiteHeader`, `SiteFooter`, `InfoPageLayout` | server components | `src/components/site/` | shared site chrome for home, static info pages, root `not-found`, `/products`, and `/product/[slug]` |
| `AuthStatus` | client component | `src/components/AuthStatus.tsx` | Clerk sign-in/profile controls rendered by `SiteHeader` |
| `getCurrentUser`, `getLiveProfile`, `hasRole` | fn | `src/lib/auth/identity.ts` | Clerk<->Prisma first-use user provisioning and live Clerk profile/role checks |
| `schema` | Yoga schema | `src/graphql/schema.ts` | consumed by `src/app/api/graphql/route.ts` (`Query.hello` only) |
| `listProducts`, `getProductBySlug`, `createProduct` | fn | `src/features/products/{queries,mutations}.ts` | shared products DAL (server-only, narrow select, DTOs, Clerk SELLER/ADMIN auth) |
| `jsonOk`, `jsonError`, `errorResponse`, `parseJsonBody` | fn | `src/lib/http.ts` | shared route response, JSON parsing, and Zod error helpers |
| `GET`/`POST` | route | `src/app/api/products/route.ts` | zod-validated list + SELLER/ADMIN create product (201/400/401/403/409) |
| `GET`/`POST` | route | `src/app/api/protected/route.ts` | Clerk-gated example (401/200 GET, zod-validated POST) |
| `POST` | route | `src/app/api/webhooks/clerk/route.ts` | optional Svix-verified Clerk user sync (`user.created`/`updated`/`deleted`) |
| `GET` | route | `src/app/api/health/route.ts` | liveness (`200`, skips Clerk) + `?ready=1` DB readiness (`200`/`503`) |
| `RootLayout` | layout | `src/app/layout.tsx` | `ClerkProvider`, Inter font, `globals.css`, root metadata template |
| `ProductsPage` | server page | `src/app/products/page.tsx` | `SiteHeader`/`SiteFooter`, validated `searchParams` -> `listProducts`, `_components/`, metadata, `loading.tsx` |
| `ProductDetailPage` | server page | `src/app/product/[slug]/page.tsx` | `SiteHeader`/`SiteFooter`, active product detail via `getProductBySlug`, `generateMetadata`, `loading.tsx`, `not-found.tsx` |
| `ProductCard`, `RatingStars` | server components | `src/features/products/components/ProductCard.tsx` | consolidated catalog card (`ProductGrid`) and accessible star ratings (`ProductCard`, `ProductDetailPage`) |
| `uploadToS3`, `createPresignedUploadUrl`, `sendEmail` | fn | `src/lib/{s3,sendgrid}.ts` | server-only, lazy clients, no app callers yet |

## CONVENTIONS
- Server Components by default; add `'use client'` only for hooks/interactivity.
- Aliases: `@/*` -> `src/*` (the only alias).
- Prettier (config in `prettier.config.mjs`): single quotes, semicolons, width 100, trailing commas `all`, Tailwind class sorting via `prettier-plugin-tailwindcss` (also inside `cn()`/`cva()`). The codebase is fully formatted and CI runs `format:check`; run `bun run format` before committing. Markdown is excluded in `.prettierignore`.
- Input validation uses Zod 4 schemas (e.g. `src/features/products/schemas.ts`) with `zodFieldErrors()` for field-level 400 responses.
- Errors in routes use `src/lib/http.ts` (`jsonOk`, `jsonError`, `errorResponse`, `parseJsonBody`).
- Branches: agents may only create `agent/*` branches (repository ruleset); one PR per step, as in docs/modernization-audit.md.
- Stacked PRs: branch each layer from its parent layer's final commit and never merge layers into each other, so GitHub's auto-rebase replays cleanly after a lower layer merges. Agents cannot force-push, so a layer that needs restacking gets a new branch. GitHub only honors the owner's ruleset bypass for the lowest PR in a stack, so stacks are merged one layer at a time from the bottom.
- Money fields are Prisma `Decimal` (`Product.price`, `Order.total`, `OrderItem.price`) - convert before JSON/arithmetic.

## ANTI-PATTERNS (THIS PROJECT)
- Do not instantiate `PrismaClient` inside `src/` - use the singleton.
- Do not authorize from the cached DB `User.role` column, Clerk unsafe metadata, or session claims - identity is Clerk, users sync via `getCurrentUser()` first-use provisioning and optional `POST /api/webhooks/clerk`, and roles are checked live via `hasRole(...roles)` (`publicMetadata.role`). Placeholder `seed_*` users cannot sign in.
- Do not hard-delete User or Product rows - set `deletedAt`; Restrict FKs will block deletes that would erase order history.
- Never merge branch `soak-test-ci` - its workflow just sleeps 35 min.

## COMMANDS
```bash
bun install
docker compose --env-file .env.local up -d postgres # local DB on 127.0.0.1:5432
bun run db:generate                           # generates src/generated/prisma (bunx --bun prisma)
bun --env-file=.env.local run db:migrate      # dev migrations (prisma.config.ts reads .env, not .env.local)
bun --env-file=.env.local run db:migrate:deploy
bun --env-file=.env.local run db:seed         # dev-only fixture seed (bun prisma/seed.ts)
bun run dev                                   # Next dev on Bun, :3000
bun run build                                 # Next production build on Bun
bun run start                                 # Next production server on Bun
bun run check:bun-runtime                     # asserts db:generate/build/start/dev run on Bun (Linux; build env; rewrites .next)
bun run typecheck
bun run lint                                  # eslint . (flat config)
bun run lint:fix
bun run format                                # prettier --write . (code and config; *.md is ignored)
bun run format:check                          # enforced in CI
bun run test                                  # Vitest 5 on Bun (bun --bun vitest run); test:watch for watch mode
```

## NOTES
- **Runtime:** `dev`, `build` and `start` force Bun via `bun --bun next`; Prisma CLI scripts force Bun via `bunx --bun prisma`. The seed command in `prisma.config.ts` already runs on Bun. Keep Node 26 for unmodified tooling and rollback; do not use `Bun.*` in application code. `src/test/runtime-scripts.test.ts` fails CI if a script loses `--bun`; `bun run check:bun-runtime` checks that the running processes are Bun. Both fail on purpose after a Node rollback. See [Bun pilot results and rollback](docs/bun-pilot.md) for the remaining live checks.
- **Tests:** Vitest 5 run on Bun (`bun --bun vitest run`); config in `vitest.config.mts`, setup in `vitest.setup.ts`. Tests live beside the code as `src/**/*.test.{ts,tsx}` (and `prisma/migrations.test.ts`); default environment is `node`, component tests opt into jsdom with `// @vitest-environment jsdom`. `server-only` is aliased centrally to `src/test/server-only-stub.ts` (the real package throws outside RSC) - do not `vi.mock` it per file. CI runs `bun run test` between Typecheck and Build.
- **Lint:** ESLint 10 flat config in `eslint.config.mjs`: `eslint-config-next/core-web-vitals` + `/typescript` + `eslint-config-prettier/flat`, `globalIgnores` for `.next`, `out`, `build`, `next-env.d.ts`, `src/generated`. `next lint` no longer exists; run `eslint .`. Warnings (unused vars) remain; errors fail CI.
- **Env at build:** `next.config.ts` imports `src/env.ts`, so `next build` and `next typegen` (typecheck) fail without `DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. CI sets placeholders at job level; `SKIP_ENV_VALIDATION=1` bypasses.
- **CI:** runs `bun install --frozen-lockfile`, `bunx prisma generate` (without the local `db:generate` script's `--bun` flag), lint, format:check, typecheck, test and build, keeping the `test` job and the `.cmddeck/ci-fail` switch. Creating `.cmddeck/ci-fail` deliberately fails CI (used by merger tooling) - never commit it by accident.
- **Migrations:** committed; baseline is `prisma/migrations/0_init`, followed by `*_data_integrity` (soft delete, Restrict FKs, indexes, `OrderItem.productName`, SQL CHECK constraints) and `*_clerk_identity` (`clerkId`, `clerkUpdatedAt`, drops `password`, refuses non-empty `users` table; see `docs/clerk-cutover.md`). Add schema changes with `bun --env-file=.env.local run db:migrate` and commit the generated migration.
- **Docker:** `docker compose --env-file .env.local up` uses `Dockerfile` (`node:26.13.1-slim` + Bun 1.4.5, runs `bun run dev`) with loopback Postgres and one-off `migrate`; `Dockerfile.prod` builds the ECS-ready Bun standalone `runner`, Node 26 rollback `node-runner`, and one-off `migrator` (not deployed). See `docs/deploy-ecs.md`.
- **`next.config.ts`:** sets `output: 'standalone'` and `images.remotePatterns` for `https://images.unsplash.com` only.

## S12 organization and UX (complete)

S12 is complete across home, static info pages, catalog (`/products`), product detail (`/product/[slug]`), and contributor documentation (`README.md`, T13):

- Home category tiles use `/products?category=<slug>`. Static pages exist for `/about`, `/contact`, `/help`, `/shipping`, and `/returns`; unsupported `/blog`, `/newsletter`, and `/social` footer links were removed.
- Shared `SiteHeader` and `SiteFooter` (`src/components/site/`) are used across `/`, `/not-found`, static info pages, `/products`, and `/product/[slug]`.
- Audit reconciliation: D8, D9, D18, T13, R2 (card consolidation), and R7 are done; R8 is done for home and products (`src/app/dashboard/page.tsx` remains not decomposed); T14 optional repo hygiene, S13 live pilot / Node fallback CI, and ECS rollout remain open (see `docs/modernization-audit.md`).
