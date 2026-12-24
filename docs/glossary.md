# Glossary

Terms this repo uses for accounts, as the Prisma schema and the `protected` and `webhooks` API routes define them.

- **User** — A row in the `users` table, keyed by the unique Clerk ID (`clerkId`) and holding a cached profile snapshot (name, email, avatar, role, `clerkUpdatedAt`) plus a `deletedAt` tombstone; the protected route returns it and reads its name and email.
- **Role** — The `Role` enum value on a user (`USER`, `SELLER`, `ADMIN`), defaulting to `USER`; the Clerk webhook takes it from Clerk public metadata and falls back to `USER` for anything else, and deletion resets it to `USER`.
- **Session** — A Clerk sign-in session, which this repo never stores: the protected route identifies the user by the session's Clerk ID (401 without one), and the webhook route acknowledges session events without writing to the database.
- **Webhook** — A signed Clerk event handled by `POST /api/webhooks/clerk`, which verifies the signing secret, upserts a user on `user.created` and `user.updated`, and tombstones one on `user.deleted`.
