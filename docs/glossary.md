# Glossary

This glossary defines the account terms used by the Prisma schema, auth helpers, and API routes.

- **User** — A local account record in the `users` table linked to a Clerk user by its unique `clerkId`, storing a cached profile snapshot and an optional `deletedAt` tombstone.
- **Role** — A `Role` enum value (`USER`, `SELLER`, or `ADMIN`) read from Clerk public metadata that defaults to `USER` when missing or unrecognized and resets to `USER` on deletion.
- **Session** — A Clerk-managed sign-in state that is not stored in the database, where auth resolves the active user from the authenticated Clerk user ID (not the session ID) and the webhook route ignores non-user events.
- **Webhook** — A signed Clerk event handled by `POST /api/webhooks/clerk`, which verifies the event signature using the signing secret, creates or updates active users with newer snapshots on `user.created` and `user.updated`, and tombstones users with `deletedAt` on `user.deleted`.
