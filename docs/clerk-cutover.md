# Clerk cutover runbook

How to move the marketplace's identity to Clerk on a database. Clerk is the only identity source: the `users` table keys on `clerkId`, and passwords are gone.

## Who this is for

Operators deploying the `clerk_identity` migration (`20261130100000_clerk_identity`) to a database. Read it before you run `db:migrate` or `db:migrate:deploy` anywhere that is not a throwaway local database.

This migration supports only a **new, empty database**. There is no path that carries existing users over.

## Prerequisites

- A Clerk instance (development or production) for this environment.
- These environment variables, validated in `src/env.ts` (template: `env.example`):
  - `CLERK_SECRET_KEY` (required)
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (required; inlined at build time)
  - `CLERK_WEBHOOK_SIGNING_SECRET` (optional in the schema, but the webhook route throws without it; see below)
  - `DATABASE_URL`
- Bun and the repo dependencies installed (`bun install`, then `bun run db:generate`).

## Fresh, empty database

1. Point `DATABASE_URL` at the new database.
2. Apply the migrations:
   - Local development: `bun run db:migrate` (`prisma migrate dev`).
   - Deployed environments: `bun run db:migrate:deploy` (`prisma migrate deploy`).
3. Do not seed it unless it is a development database.

The migration adds `clerkId` (unique, required) and `clerkUpdatedAt`, makes `email` nullable, drops `password`, and replaces the unique email index with `users_clerkId_key`.

**Seed:** `bun run db:seed` throws when `NODE_ENV=production`. In development it upserts three fixture users (`seed_admin`, `seed_seller`, `seed_buyer`) plus categories and products. Those `clerkId` values are placeholders, not Clerk accounts, and cannot sign in. Seeding makes `users` non-empty, so seed only after the migration has run.

## If `users` already has rows

The migration refuses to run. It takes an `ACCESS EXCLUSIVE` lock on `users`, checks for any row, and if one exists raises `clerk_identity migration refused: the "users" table is not empty` inside its transaction. Everything rolls back: no rows are changed and the schema is untouched. Existing rows are never relinked by email and never given placeholder IDs.

The repo has no tool to import or convert existing users. What to do instead:

- Deploy to a new, empty database and point the app at it. Existing data stays in the old database, unchanged.
- If the rows are throwaway (for example, a development database with seed data), recreate the database or empty `users` yourself, then re-run the migration. Rows in `users` are referenced by history tables with Restrict foreign keys, so this only works when no dependent orders or products exist. Check this first; do not do it on data you need.
- Moving real users and their history to Clerk needs a separate plan. See "Open questions".

## Clerk webhook

Webhooks are optional for correctness, because the app also provisions a user row on first use. They keep the stored profile fresh and handle deletions without waiting for the user to return.

1. In the Clerk dashboard, add an endpoint: `https://<your-host>/api/webhooks/clerk`.
2. Subscribe to `user.created`, `user.updated`, and `user.deleted`. The handler processes only these; any other verified event returns 204 and is ignored.
3. Copy the endpoint's signing secret into `CLERK_WEBHOOK_SIGNING_SECRET` and redeploy.

Behaviour, from `src/app/api/webhooks/clerk/route.ts`:

- A request that fails signature verification gets 400. If the secret is unset, the route throws.
- `user.created` / `user.updated` insert the row by Clerk ID, or update an existing active row only when the event is newer than the stored `clerkUpdatedAt`.
- `user.deleted` soft-deletes the row (`deletedAt` set, cached role reset to `USER`). It also records a deleted row for an unknown ID, so a late `user.created` cannot revive it.
- The route is under the `/api` matcher in `src/proxy.ts`. Check that the endpoint is reachable by Clerk without a session.

## Granting roles

Set `publicMetadata.role` on the user in the Clerk dashboard to `SELLER` or `ADMIN` (case is ignored). Any other value, or none, means `USER`. Use public metadata only; unsafe metadata is ignored.

Roles are checked live. `hasRole` in `src/lib/auth/identity.ts` reads the role from Clerk on every request and never uses the `role` column in the database, which is only a cached snapshot. A role change takes effect on the next request, with or without webhooks. If Clerk cannot be reached, the session maps to no active local user, or the profile belongs to a different Clerk ID, `hasRole` denies access.

## Verification checklist

1. Start the app with the env vars above and apply the migration.
2. Sign up a new user at `/sign-up`.
3. Open `/dashboard`. It should render with your name, email, and Clerk user ID.
4. Check `users`: one row with that `clerkId`, role `USER`, `deletedAt` null.
5. Set `publicMetadata.role` to `SELLER` in Clerk. A `hasRole` check should pass on the next request. Remove it or set a different value, and it should deny. The `role` column may lag behind; that is expected.
6. If the webhook is configured, change the user's name in Clerk and confirm the row updates. Use the endpoint's delivery log in Clerk to see 204 responses.
7. Delete the user in Clerk. The row should get `deletedAt` set and role `USER`, and `/dashboard` for that session should return not found.

## Rollback

- **Before the migration:** nothing to undo. Do not deploy the new app build against the old schema.
- **Migration refused:** nothing changed. Fix the cause (use an empty database) and re-run.
- **After a successful migration:** `password` has been dropped and no down migration exists. Reverting the schema means restoring a backup of the database taken beforehand; take one first.
- **App only:** redeploying the previous build against the migrated schema will not work, because the old code expects `password` and email-based identity.
- **Webhook:** to stop sync, disable the endpoint in Clerk. Users are still provisioned on first use and roles are still read live.

## Open questions

- There is no documented procedure or tool for migrating existing users to Clerk accounts. The migration deliberately does not do it.
- `hasRole` has no callers outside its own tests in this branch. Which routes and pages enforce roles is decided in S11.
- `src/proxy.ts` only calls `auth.protect()` for `/dashboard` and `/user-profile`, and `src/proxy.test.ts` asserts `/api/webhooks/clerk` stays public. Whether a load balancer or WAF in front of the app lets Clerk's requests through is per environment and not covered here.
