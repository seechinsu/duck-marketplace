# Duck Marketplace

Contributor guide for Duck Marketplace — a Next.js 16 (App Router) + React 19 + TypeScript application backed by Prisma 7 / PostgreSQL 15 and Clerk v7 authentication, styled with Tailwind CSS 4 and shadcn/ui primitives.

## Stack and Runtime

- **Runtime & package manager:** Bun `1.4.5` (`packageManager`, `bun.lock`). `dev`, `build`, and `start` force Bun via `bun --bun next`; Prisma CLI scripts use `bunx --bun prisma`; seeding runs `bun prisma/seed.ts`.
- **Node 26 fallback:** Node `26.13.1` (`.nvmrc`, `engines.node: ">=26 <27"`) is kept for unmodified tooling and production rollback. Do not use `Bun.*` APIs in application code. See [Bun pilot results and rollback](docs/bun-pilot.md) for remaining live gate checks and rollback steps.
- **Data & validation:** Prisma `7.10.1` (`@prisma/adapter-pg`, generated client in `src/generated/prisma`, committed migrations in `prisma/migrations/`) and Zod 4 (`src/env.ts`, `src/features/products/schemas.ts`).
- **UI & quality:** Tailwind CSS 4, shadcn/ui (`src/components/ui/`), Lucide icons, ESLint 10 flat config, Prettier (`prettier-plugin-tailwindcss`), and Vitest 5 running on Bun (`bun --bun vitest run`).

## Quick Start (Local)

Prerequisites: Bun `1.4.5`, Node `26.13.1`, and PostgreSQL 15 (or Docker Compose for Postgres).

```bash
bun install
cp env.example .env.local                          # fill in DATABASE_URL, CLERK_SECRET_KEY, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
docker compose --env-file .env.local up -d postgres # optional local Postgres on 127.0.0.1:5432
bun run db:generate
bun --env-file=.env.local run db:migrate           # prisma.config.ts reads .env (not .env.local) via dotenv/config
bun --env-file=.env.local run db:seed              # optional dev-only seed (refuses NODE_ENV=production)
bun run dev                                        # http://localhost:3000
```

- **Local env for Prisma CLI:** `prisma.config.ts` imports `dotenv/config` (`.env` only), so pass `--env-file=.env.local` (or export `DATABASE_URL` / use `.env`) when running `db:migrate`, `db:migrate:deploy`, `db:studio`, or `db:seed`.
- **Fresh DB & dev seed:** The `clerk_identity` migration requires an empty `users` table when first applied (see [Clerk cutover runbook](docs/clerk-cutover.md)). This restriction does not apply after the migration has been applied. `db:seed` upserts placeholder users (`seed_admin`, `seed_seller`, `seed_buyer`), categories, and products; those placeholder `clerkId`s are not Clerk accounts and cannot sign in.

## Clerk Authentication Setup

Clerk v7 (`@clerk/nextjs`) is the sole identity source. `src/proxy.ts` runs `clerkMiddleware()`, protecting `/dashboard(.*)` and `/user-profile(.*)` while keeping `/api/health` independent of Clerk and `/api/webhooks/clerk` public.

- **Required keys:** Create a Clerk application and set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` in `.env.local` (routing defaults in `env.example` match `/sign-in` and `/sign-up`).
- **First-use provisioning & optional webhook:** `getCurrentUser()` (`src/lib/auth/identity.ts`) provisions an active local `users` row on first authenticated request. For background profile updates and soft-deletes, configure a Clerk webhook at `POST /api/webhooks/clerk` (`user.created`, `user.updated`, `user.deleted`) and set `CLERK_WEBHOOK_SIGNING_SECRET`.
- **Server-managed roles:** Grant `SELLER` or `ADMIN` via Clerk `publicMetadata.role` (default `USER`). `hasRole(...)` always checks live Clerk public metadata—never the cached DB `User.role` column, unsafe metadata, or session claims.
- **Cutover & database restrictions:** The `clerk_identity` migration refuses to run if `users` already has rows. Read [Clerk cutover runbook](docs/clerk-cutover.md) for non-empty DB restrictions, placeholder seed identities, and cutover/rollback details.

## Routes, Products Domain, and API

- **App routes:** `/` (home), `/products` (validated search, category slug filter, pagination), `/product/[slug]` (detail, reviews, `loading.tsx`, `not-found.tsx`), `/sign-in`, `/sign-up`, `/dashboard` (protected), `/user-profile` (protected), `/about`, `/contact`, `/help`, `/shipping`, `/returns`.
- **Products domain (`src/features/products/`):** Server-only queries (`listProducts`, `getProductBySlug`) and mutations (`createProduct`, `requireProductSeller`) share Zod 4 schemas (`schemas.ts`) and explicit JSON DTOs (`dto.ts`: `price` as a 2-decimal string, dates as ISO strings). `actions.ts` exposes `createProductAction` (no seller UI wires it up yet).
- **`GET /api/products`:** Validates `page` (positive int, default `1`), `limit` (`1..48`, default `12`), `search` (trimmed, max `100`), `category` (valid slug, max `100`). Returns `200` with `{ items: ProductListItemDto[], pagination: { page, limit, total, totalPages } }` (active, non-deleted products with `price` string, `createdAt` ISO string, `seller: { id, name }`, `category: { name, slug }`, `reviews: { average, count }`), `400` (`{ error, fieldErrors }`), or `500`.
- **`POST /api/products`:** Requires a signed-in Clerk session mapped to an active local user (`401`) with live `SELLER` or `ADMIN` role (`403`); `sellerId` is derived server-side. Body (`createProductSchema`): `name` (`1..200`), `description` (`1..5000`), `price` (finite positive decimal, `<=2` decimals within `Decimal(10, 2)`), `sku` (`1..100`), `categoryId` (`1..100`), optional `slug` (valid slug, max `200`; derived from `name` if omitted), optional `stock` (int `0..2147483647`, default `0`), optional `images` (up to `10` `https://` URLs, default `[]`; Next Image rendering allows `images.unsplash.com` only per `next.config.ts`). Returns `201` with `ProductDto` (adds `isActive`, `updatedAt`, `sellerId`, `categoryId`, `reviewList`), `400` (malformed JSON, schema errors, or invalid `categoryId`), `401`, `403`, `409` (duplicate `sku` or `slug` with `fieldErrors`), or `500`.
- **Other endpoints:** `GET /api/health` (`200` liveness; `?ready=1` runs `SELECT 1`, returns `200`/`503`), `GET`/`POST /api/protected` (Clerk-gated example; `401`/`200` GET, zod-validated `{ message }` POST), `POST /api/webhooks/clerk` (Svix-verified sync), `/api/graphql` (GraphQL Yoga 6 with only `Query.hello`; GraphiQL and introspection disabled in production).

### Current Limitations

- **No cart, checkout, order, or seller UI flows:** `Add to Cart` and `View Orders` controls are disabled placeholders; product creation is API/Server-Action only.
- **Unwired helpers & minimal GraphQL:** `src/lib/s3.ts` (S3 upload/presigner) and `src/lib/sendgrid.ts` (SendGrid email) are server-only helpers with unit tests and no product/user callers yet; `/api/graphql` exposes only `Query.hello`.

## Commands and CI Checks

- **App & runtime:** `bun run dev`, `build`, `start` (`bun --bun next`); `bun run check:bun-runtime` (Linux process check; rewrites `.next`).
- **Database:** `bun run db:generate` generates `src/generated/prisma` using `bunx --bun prisma generate`; with `--env-file=.env.local` (or `.env`): `db:migrate`, `db:migrate:deploy`, `db:seed` (dev-only), `db:studio`.
- **Quality & tests:** `bun run lint` / `lint:fix` (ESLint 10), `format` / `format:check` (Prettier, ignores `*.md`), `typecheck` (`next typegen && tsc --noEmit`), `test` / `test:watch` (Vitest 5 on Bun: `bun --bun vitest run`).

`next.config.ts` imports `src/env.ts`, so `typecheck` and `build` validate required env vars (provide `.env.local`, placeholders, or `SKIP_ENV_VALIDATION=1`). CI (`.github/workflows/pr-checks.yml`, job `test`) runs: `bun install --frozen-lockfile`, `bunx prisma generate`, `bun run lint`, `bun run format:check`, `bun run typecheck`, `bun run test`, and `bun run build`. Unlike the local `db:generate` script, the CI Prisma step does not pass `--bun`.

## Environment Variables

Validated by `src/env.ts` (`emptyStringAsUndefined: true`; template in `env.example`).

- **Required:** `DATABASE_URL` (PostgreSQL URL), `CLERK_SECRET_KEY`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`.
- **Optional — runtime mode:** `NODE_ENV` (`development` | `test` | `production`, default `development`).
- **Optional — Clerk routing:** `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL`, `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL`.
- **Optional — Clerk webhook:** `CLERK_WEBHOOK_SIGNING_SECRET` (required only when receiving `POST /api/webhooks/clerk`).
- **Optional — SendGrid helper:** `SENDGRID_API_KEY`, `SENDGRID_FROM_EMAIL` (`sendEmail` throws if either is missing).
- **Optional — AWS S3 helper:** `AWS_REGION` (default `us-east-1`), `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (leave keys unset on ECS to use the task role).

**Build-time vs runtime:** Next.js inlines `NEXT_PUBLIC_*` values at build time—changing them requires a rebuild. Server secrets (`DATABASE_URL`, `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SIGNING_SECRET`, `SENDGRID_API_KEY`, AWS keys) are runtime-only; never pass them as Docker build arguments or bake them into images.

### Docker Environment Variables

`docker compose` interpolates `${...}` from `.env` by default, **not** `.env.local`. Always pass `--env-file .env.local` when starting or rebuilding Compose so Clerk and optional env vars reach `app` and build args.

- **Host vs Compose `DATABASE_URL`:** Host commands (local `bun run dev`, Prisma CLI, seed) connect to `localhost:5432` (matching `env.example` and the `127.0.0.1:5432` loopback binding); if you override `POSTGRES_USER`, `POSTGRES_PASSWORD`, or `POSTGRES_DB` for Compose, set the host `DATABASE_URL` to the same credentials and database. Inside Compose, `docker-compose.yml` injects `DATABASE_URL` automatically using the `postgres` service hostname (`postgres:5432`) and `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` (defaulting to `duck_user`/`duck_password`/`duck_marketplace`).

## Docker Development vs Production Image

- **Development (`docker-compose.yml` + `Dockerfile`):** Starts `postgres` (PostgreSQL 15 bound to `127.0.0.1:5432` with healthcheck), one-off `migrate` (`bunx prisma migrate deploy`), and `app` (`node:26.13.1-slim` + Bun 1.4.5 running `bun run dev` on `:3000`). Because `Dockerfile` copies source into the image (no bind mount) and runs `prisma generate` during build, rebuild after source, schema, migration, or dependency changes:
  ```bash
  docker compose --env-file .env.local up --build                # build image, run migrate, start app
  docker compose --env-file .env.local exec app bun run db:seed  # optional dev seed
  docker compose --env-file .env.local down                      # stop services, keep postgres volume
  ```
- **Production (`Dockerfile.prod`, ECS-ready — not deployed):** Multi-stage `oven/bun:1.4.5` (Debian/glibc) build with targets `runner` (Bun standalone `bun server.js`), `node-runner` (Node 26 rollback `node server.js`), and `migrator` (one-off `bunx --bun prisma migrate deploy`). ECR/ECS infrastructure and a deployment workflow are not provisioned in this repository. See [Deploy the production image to AWS ECS](docs/deploy-ecs.md).

## Related Docs

[Clerk cutover runbook](docs/clerk-cutover.md) · [Bun runtime pilot and rollback](docs/bun-pilot.md) · [Deploy to AWS ECS](docs/deploy-ecs.md) · [Modernization audit](docs/modernization-audit.md)
