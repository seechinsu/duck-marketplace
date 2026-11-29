# PROJECT KNOWLEDGE BASE

**Generated:** 2026-11-29
**Commit:** 5b7616e
**Branch:** master

## OVERVIEW
Early-stage duck marketplace: Next.js 14 App Router + TypeScript, Prisma/PostgreSQL, Clerk auth, Tailwind + shadcn/ui. ~1.9k LOC; much is scaffolding (unused helpers, demo pages, stub CI).

## STRUCTURE
```
duck-marketplace/
├── src/
│   ├── app/            # App Router; api/ = route handlers (products, protected, graphql)
│   │   └── {test,simple-test,styling-test}/  # Tailwind demo pages, publicly routable
│   ├── components/     # app components; ui/ = shadcn primitives (button, card, input)
│   ├── lib/            # db (Prisma singleton), clerk, s3, sendgrid, utils (cn)
│   ├── graphql/        # Yoga schema (only Query.hello, no DB access)
│   ├── types/          # hand-written domain interfaces, NOT generated from Prisma
│   └── middleware.ts   # clerkMiddleware(), matcher includes /api
├── prisma/             # schema.prisma + seed.ts (no migrations dir; gitignored)
├── .cmddeck/           # CI/merger test tooling markers (see NOTES)
└── .github/workflows/pr-checks.yml
```

## WHERE TO LOOK
| Task | Location | Notes |
|------|----------|-------|
| DB access | `src/lib/db.ts` | import `{ prisma }` from `@/lib/db`; never `new PrismaClient()` in app code |
| Data model | `prisma/schema.prisma` | 8 models; all FKs `onDelete: Cascade`; tables mapped plural (`@@map`) |
| REST API | `src/app/api/<name>/route.ts` | export `GET`/`POST`, return `NextResponse.json(..., { status })` |
| Auth (server) | `auth()` / `currentUser()` from `@clerk/nextjs/server` | used inline; `src/lib/clerk.ts` helpers exist but are unused |
| Auth (client) | `src/components/AuthStatus.tsx` | only `'use client'` file in repo |
| UI primitives | `src/components/ui/` | add via `pnpm dlx shadcn@latest add <name>` (new-york style) |
| Seed data | `prisma/seed.ts` | own PrismaClient (fine: runs outside Next) |
| Env vars | `env.example`, `docker-compose.yml` | Compose reads host `.env.local`, injects at runtime |

## CODE MAP
LSP unavailable at generation; refs = distinct importing files (grep/ast-grep). Route files are framework-discovered (0 imports).

| Symbol | Type | Location | Refs | Role |
|--------|------|----------|------|------|
| `prisma` | const | `src/lib/db.ts:7` | 2 | Prisma singleton, cached on `globalThis` in dev |
| `cn` | fn | `src/lib/utils.ts:4` | 3 | clsx + tailwind-merge, used by ui primitives |
| `AuthStatus` | client component | `src/components/AuthStatus.tsx` | 2 | Clerk sign-in/profile controls (home, products) |
| `schema` | Yoga schema | `src/graphql/schema.ts` | 1 | consumed by `api/graphql/route.ts` |
| `GET`/`POST` | route | `src/app/api/products/route.ts` | - | list (filter/paginate) + create product |
| `GET`/`POST` | route | `src/app/api/protected/route.ts` | - | Clerk-gated example, 401 if no `userId` |
| `RootLayout` | layout | `src/app/layout.tsx` | - | `ClerkProvider`, Inter font, globals.css |
| `ProductsPage` | server page | `src/app/products/page.tsx` | - | `prisma.product.findMany` directly in RSC |
| `ProductCard` | component | `src/components/ProductCard.tsx` | 0 | unused; products page inlines its own card |
| `requireAuth`, `uploadToS3`, `sendEmail` | fn | `src/lib/{clerk,s3,sendgrid}.ts` | 0 | unused integration helpers |

## CONVENTIONS
- Server Components by default; add `'use client'` only for hooks/interactivity.
- Aliases: `@/*` -> `src/*` (plus `@/components`, `@/lib`, `@/types`). Jest has no alias mapping.
- Prettier: single quotes, semicolons, width 100, trailing commas `all`. Existing files are inconsistent (some double quotes / no semis); match Prettier for new code, don't mass-reformat unrelated files.
- Validation is manual truthiness checks; `zod` + `react-hook-form` are installed but unused despite README.
- Errors in routes: `try/catch` -> `console.error` -> generic 500 JSON. No shared error helper.
- Money fields are Prisma `Decimal` (`Product.price`, `Order.total`, `OrderItem.price`) - convert before JSON/arithmetic.

## ANTI-PATTERNS (THIS PROJECT)
- Do not run `pnpm format` (`prettier --write .`) as a side effect - it rewrites the whole repo.
- Do not instantiate `PrismaClient` inside `src/` - use the singleton.
- Do not trust `POST /api/products` as a pattern: unauthenticated, hard-coded `sellerId = 'temp-seller-id'` (FK will fail). TODO at line 89.
- Do not treat Prisma `User.password` / seed passwords as the auth source - identity is Clerk; no Clerk<->Prisma user sync exists.
- Never merge branch `soak-test-ci` - its workflow just sleeps 35 min.

## COMMANDS
```bash
pnpm install
docker-compose up -d postgres      # local DB on :5432 (duck_user/duck_password, db duck_marketplace)
pnpm db:generate && pnpm db:push   # schema sync (setup uses push, not migrate)
pnpm db:seed                       # tsx prisma/seed.ts
pnpm dev                           # :3000
pnpm build
pnpm lint                          # currently broken - see NOTES
pnpm test                          # currently broken - see NOTES
```

## NOTES
- **Tests:** none exist. `ts-jest` preset is not installed (absent from package.json and lockfile), and Jest config is duplicated in `package.json` and `jest.config.js` (Jest refuses multiple configs). Fix both before adding tests.
- **Lint:** `eslint.config.js` extends `airbnb-typescript`, `plugin:prettier/recommended` and uses `@typescript-eslint/*` - none installed. File also uses legacy eslintrc shape under the flat-config filename.
- **CI:** `pr-checks.yml` job `test` (required status check) only checks for `.cmddeck/ci-fail` then `echo "no tests yet"`. No Node setup/install/build. Creating `.cmddeck/ci-fail` deliberately fails CI (used by merger tooling) - never commit it by accident.
- **Migrations:** `/prisma/migrations/` is gitignored, so `pnpm db:migrate` output is never committed.
- **Dead links:** `/product/[slug]` and `/category/[slug]` are linked from pages but have no routes.
- Docker image runs `pnpm run dev` (not `next start`), Node 18, unpinned pnpm.
- `next.config.js` image hosts: `localhost`, `images.unsplash.com` only.
- `NEXTAUTH_*`, `JWT_SECRET` appear in env/compose but nothing reads them.
