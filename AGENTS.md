# PROJECT KNOWLEDGE BASE

**Updated:** 2026-12-05 (step S13)

Modernization plan and findings: docs/modernization-audit.md

## OVERVIEW
Early-stage duck marketplace: Next.js 16 + React 19 App Router + TypeScript, Prisma/PostgreSQL, Clerk auth, Tailwind 4 + shadcn/ui. ~1.9k LOC; much is scaffolding (unused integration helpers, unused UI primitives). Bun 1.4.5 is the package manager, script runner and Next.js runtime.

## STRUCTURE
```
duck-marketplace/
├── src/
│   ├── app/            # App Router; api/ = route handlers (products, protected, graphql)
│   ├── components/     # app components; ui/ = shadcn primitives (button, card, input)
│   ├── features/       # domain modules (products: schemas, dto, queries, mutations, actions)
│   ├── lib/            # db (Prisma singleton), auth/identity, http, slugify, s3, sendgrid, utils
│   ├── graphql/        # Yoga schema (only Query.hello, no DB access)
│   └── proxy.ts        # clerkMiddleware() (Next 16 proxy), matcher includes /api
├── prisma/             # schema.prisma + seed.ts + migrations/ (committed)
├── .cmddeck/           # CI/merger test tooling markers (see NOTES)
└── .github/workflows/pr-checks.yml
```

## WHERE TO LOOK
| Task | Location | Notes |
|------|----------|-------|
| DB access | `src/lib/db.ts` | import `{ prisma }` from `@/lib/db`; never `new PrismaClient()` in app code. Client is generated into `src/generated/prisma` (gitignored; run `bun run db:generate`); types import from `@/generated/prisma/client`. Seed is configured in `prisma.config.ts` |
| Data model | `prisma/schema.prisma` | 8 models; soft delete (`deletedAt`) on User/Product; history FKs Restrict; owned leaf rows Cascade; tables mapped plural (`@@map`) |
| Products domain | `src/features/products/` | `schemas.ts` (zod 4), `dto.ts`, `queries.ts` (`listProducts`, `getProductBySlug`), `mutations.ts` (`createProduct`), `actions.ts` (Server Actions), `components/ProductCard.tsx` |
| REST API | `src/app/api/<name>/route.ts` | export `GET`/`POST`, use shared helpers in `src/lib/http.ts` (`jsonOk`, `jsonError`, `parseJsonBody`, `zodFieldErrors`) |
| Auth (server) | `src/lib/auth/identity.ts` | `getCurrentUser()`, `getLiveProfile()`, `hasRole(...roles)` (live Clerk metadata); Clerk cutover runbook: `docs/clerk-cutover.md` |
| Auth (client) | `src/components/AuthStatus.tsx` | Clerk sign-in/profile controls (`'use client'`; `src/app/error.tsx` is also a client boundary) |
| Site chrome | `src/components/site/` | reusable server `SiteHeader`, `SiteFooter`, and `InfoPageLayout` (ready for products pages to adopt) |
| UI primitives | `src/components/ui/` | Tailwind 4 / React 19 shadcn primitives; CSS-first theme in `src/app/globals.css`; add via `bunx shadcn@latest add <name>` (new-york style) |
| Seed data | `prisma/seed.ts` | own PrismaClient (fine: runs outside Next) |
| Env vars | `src/env.ts` | validated with zod; import `{ env }` from '@/env' in server code. Template: `env.example`; Compose reads host `.env.local`, injects at runtime |

## CODE MAP
LSP unavailable at generation; refs = distinct importing files (grep/ast-grep). Route files are framework-discovered (0 imports).

| Symbol | Type | Location | Refs | Role |
|--------|------|----------|------|------|
| `prisma` | const | `src/lib/db.ts:7` | 2 | Prisma singleton, cached on `globalThis` in dev |
| `cn` | fn | `src/lib/utils.ts:4` | 3 | clsx + tailwind-merge, used by ui primitives |
| `AuthStatus` | client component | `src/components/AuthStatus.tsx` | 2 | Clerk sign-in/profile controls (home, products) |
| `schema` | Yoga schema | `src/graphql/schema.ts` | 1 | consumed by `api/graphql/route.ts` |
| `listProducts`, `getProductBySlug`, `createProduct` | fn | `src/features/products/{queries,mutations}.ts` | 4 | shared products DAL (server-only, narrow select, DTOs, Clerk SELLER/ADMIN auth) |
| `jsonOk`, `jsonError`, `parseJsonBody` | fn | `src/lib/http.ts` | 3 | shared route response, JSON parsing, and Zod error helpers |
| `GET`/`POST` | route | `src/app/api/products/route.ts` | - | zod-validated list + SELLER/ADMIN create product (201/400/401/403/409) |
| `GET`/`POST` | route | `src/app/api/protected/route.ts` | - | Clerk-gated example (401/200 GET, zod-validated POST) |
| `RootLayout` | layout | `src/app/layout.tsx` | - | `ClerkProvider`, Inter font, globals.css |
| `ProductsPage` | server page | `src/app/products/page.tsx` | - | validated `searchParams` -> `listProducts`, decomposed into `_components/`, per-route metadata, `loading.tsx` |
| `ProductDetailPage` | server page | `src/app/product/[slug]/page.tsx` | - | active product detail via `getProductBySlug`, `generateMetadata`, `loading.tsx`, `not-found.tsx` |
| `ProductCard` | server component | `src/features/products/components/ProductCard.tsx` | 1 | consolidated card taking `ProductListItemDto`, accessible ratings, formatted decimal price |
| `uploadToS3`, `createPresignedUploadUrl`, `sendEmail` | fn | `src/lib/{s3,sendgrid}.ts` | 0 | server-only, lazy clients, no callers yet |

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
- Do not treat Prisma `User.password` / seed passwords as the auth source - identity is Clerk; no Clerk<->Prisma user sync exists.
- Do not hard-delete User or Product rows - set `deletedAt`; Restrict FKs will block deletes that would erase order history.
- Never merge branch `soak-test-ci` - its workflow just sleeps 35 min.

## COMMANDS
```bash
bun install
docker-compose up -d postgres                 # local DB on :5432 (duck_user/duck_password, db duck_marketplace)
bun run db:generate && bun run db:migrate     # schema sync via committed migrations
bun run db:seed                               # bun prisma/seed.ts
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
- **Tests:** Vitest 5 run on Bun (`bun --bun vitest run`); config in `vitest.config.mts`, setup in `vitest.setup.ts`. Tests live beside the code as `src/**/*.test.{ts,tsx}`; default environment is `node`, component tests opt into jsdom with `// @vitest-environment jsdom`. `server-only` is aliased centrally to `src/test/server-only-stub.ts` (the real package throws outside RSC) - do not `vi.mock` it per file. CI runs `bun run test` between Typecheck and Build.
- **Lint:** ESLint 10 flat config in `eslint.config.mjs`: `eslint-config-next/core-web-vitals` + `/typescript` + `eslint-config-prettier/flat`, `globalIgnores` for `.next`, `out`, `build`, `next-env.d.ts`, `src/generated`. `next lint` no longer exists; run `eslint .`. Warnings (unused vars) remain; errors fail CI.
- **Env at build:** `next.config.ts` imports `src/env.ts`, so `next build` and `next typegen` (typecheck) fail without `DATABASE_URL`, `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. CI sets placeholders at job level; `SKIP_ENV_VALIDATION=1` bypasses.
- **CI:** runs bun install, prisma generate, lint, typecheck, test and build, keeping the `test` job and the `.cmddeck/ci-fail` switch. Creating `.cmddeck/ci-fail` deliberately fails CI (used by merger tooling) - never commit it by accident.
- **Migrations:** committed; baseline is `prisma/migrations/0_init`; the second, `*_data_integrity`, adds soft delete, Restrict FKs, indexes, `OrderItem.productName` and CHECK constraints (CHECKs exist only in SQL; `migrate diff` ignores them). Add schema changes with `bun run db:migrate` and commit the generated migration; databases created earlier with `db push` need Prisma `migrate resolve --applied 0_init` once.
- **Docker:** `docker compose up` uses the `node:26.13.1-slim` dev image (runs `bun run dev`); `Dockerfile.prod` builds the Bun standalone `runner`, Node rollback `node-runner` and one-off `migrator`. See `docs/deploy-ecs.md`.
- `next.config.js` image hosts: `localhost`, `images.unsplash.com` only.

## S12 home and site chrome

Home category tiles use `/products?category=<slug>`. Static pages exist for `/about`, `/contact`, `/help`, `/shipping`, and `/returns`; unsupported `/blog`, `/newsletter`, and `/social` footer links were removed.

- **Audit status (S12 non-product):** D8 (home only: removed unused `auth()`/`currentUser()` from `src/app/page.tsx`), D9 (home and footer links fixed), D18 (home: removed the non-filtering search box; working search is on `/products`, valid heading order, `aria-hidden` decorative icons/emoji), R7 (root `not-found.tsx`, `error.tsx`, `loading.tsx`, per-route `metadata` on home/static/not-found routes, duplicate Inter rule removed from `src/app/globals.css`), R8 (home decomposed into `src/components/site/` and `src/app/_components/`).
