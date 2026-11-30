# Local Checks & Testing

Run the same checks locally that `.github/workflows/pr-checks.yml` executes on pull requests.

## Prerequisites

- Bun `1.4.5` (`packageManager` in `package.json`)
- Node.js `>=26 <27` (pinned in `.nvmrc`)

## Environment Variables for Typecheck

`next.config.ts` imports `src/env.ts`, so `next typegen` (run by `typecheck`) and `next build` validate environment variables with Zod before completing.

Copy `env.example` to `.env.local` before running `typecheck`. The three required variables are:

- `DATABASE_URL` — valid URL (no live database is needed for `prisma generate` or `typecheck`)
- `CLERK_SECRET_KEY` — non-empty string
- `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` — non-empty string

Placeholder values from `env.example` are sufficient for local checks. Alternatively, prefix the command with `SKIP_ENV_VALIDATION=1` to bypass Zod validation.

## Running Checks

Run the checks in the same order as CI:

```bash
# 1. Install dependencies (matches CI; use `bun install` when updating bun.lock)
bun install --frozen-lockfile

# 2. Generate the Prisma client into src/generated/prisma (CI runs `bunx prisma generate`)
bun run db:generate

# 3. Lint with ESLint (`bun run lint:fix` to auto-fix)
bun run lint

# 4. Check Prettier formatting (`bun run format` to auto-format; *.md is ignored)
bun run format:check

# 5. Generate Next.js route types and run TypeScript (`next typegen && tsc --noEmit`)
bun run typecheck

# 6. Run Vitest test suite (`bun run test:watch` for watch mode)
bun run test
```

CI also runs `bun run build` as the final step after `test`.

## Notes

- `prisma.config.ts` defaults an unset `DATABASE_URL` to an empty string so `db:generate` works without a database.
- Tests match `src/**/*.test.{ts,tsx}` and run under Vitest on Bun (`bun --bun vitest run`).
