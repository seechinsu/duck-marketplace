# API Routes

Reference for the HTTP route handlers under `src/app/api/`.

| Path                  | Methods                  | Requires sign-in                  | Description                                                                                                                                                                                                                               |
| --------------------- | ------------------------ | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/api/graphql`        | `GET`, `POST`, `OPTIONS` | No                                | Serves the GraphQL Yoga endpoint (currently only the public `hello` query), with GraphiQL and introspection disabled in production.                                                                                                       |
| `/api/health`         | `GET`                    | No                                | Returns `{ "status": "ok" }` for liveness, or checks database connectivity with `SELECT 1` when `ready=1` is passed (returning `503` `{ "status": "unavailable" }` on failure).                                                           |
| `/api/products`       | `GET`, `POST`            | `POST` only (`SELLER` or `ADMIN`) | Lists active products with optional `page`, `limit`, `search`, and `category` (slug) query parameters on `GET`, or creates a product for the signed-in seller or admin on `POST`.                                                         |
| `/api/protected`      | `GET`, `POST`            | Yes                               | Returns `message`, `userId` (Clerk ID), and `user` (`id`, `name`, `email`) on `GET`, or validates a `message` payload and returns `message`, `userId`, and `data.message` on `POST`.                                                      |
| `/api/webhooks/clerk` | `POST`                   | No (webhook signature)            | Verifies Clerk webhook signatures, upserts newer snapshots on `user.created` and `user.updated`, tombstones rows (`deletedAt`, `role: 'USER'`) on `user.deleted` in the `users` table, and acknowledges other verified events with `204`. |

## Product list parameters

`GET /api/products` checks its query parameters with `listProductsQuerySchema` in `src/features/products/schemas.ts`. `page` defaults to 1. `limit` defaults to 12 and can be at most 48. `search` can be up to 100 characters, and `category` must be a valid slug. An invalid value returns `400` with `fieldErrors`.

## Error responses

`/api/products` returns errors as JSON with an `error` message. When the server knows which fields are wrong, the body also has `fieldErrors`, which maps each field name to a list of messages. Errors that don't belong to one field are listed under `_form`. The helpers are in `src/lib/http.ts`.
