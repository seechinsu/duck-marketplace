# Glossary

This glossary defines the account terms used by the Prisma schema, auth helpers, and API routes.

- **User** — A local account record in the `users` table linked to a Clerk user by its unique `clerkId`, storing a cached profile snapshot and an optional `deletedAt` tombstone.
- **Role** — A `Role` enum value (`USER`, `SELLER`, or `ADMIN`) read from Clerk public metadata that defaults to `USER` when missing or unrecognized and resets to `USER` on deletion.
- **Session** — A Clerk-managed sign-in state that is not stored in the database, where auth resolves the active user from the authenticated Clerk user ID (not the session ID) and the webhook route ignores non-user events.
- **Webhook** — A signed Clerk event handled by `POST /api/webhooks/clerk`, which verifies the event signature using the signing secret, creates or updates active users with newer snapshots on `user.created` and `user.updated`, and tombstones users with `deletedAt` on `user.deleted`.

## Catalogue terms

These terms are used in `prisma/schema.prisma` and `src/app/products/`.

- **Product** — A listed item stored as a `Product` row with a name, slug, description, price, images, stock and sku, which `listProducts` returns to the products page only when `isActive` is true and `deletedAt` is null.
- **Category** — A named group stored as a `Category` row that every product belongs to exactly one of; the products page passes the chosen category's slug to `listProducts` as a filter.
- **Seller** — The `User` recorded in `Product.sellerId` who owns a product, and who needs the `SELLER` or `ADMIN` role to create one (checked by `requireProductSeller`).
- **Price** — The product's price, stored as `Product.price` with `Decimal(10, 2)` precision and shown on product cards as a dollar amount with two decimal places (formatted by `formatDecimalPrice`).
