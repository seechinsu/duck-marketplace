# API Routes

Reference for the HTTP route handlers under `src/app/api/`.

| Path | Methods | Requires sign-in | Description |
| --- | --- | --- | --- |
| `/api/graphql` | `GET`, `POST`, `OPTIONS` | No | Serves the GraphQL Yoga endpoint, with GraphiQL and introspection disabled in production. |
| `/api/health` | `GET` | No | Returns `{ status: 'ok' }` for liveness and checks database connectivity with `SELECT 1` when `ready=1` is passed. |
| `/api/products` | `GET`, `POST` | `POST` only (`SELLER` or `ADMIN`) | Lists products with optional pagination, search, and category query parameters, or creates a product for the signed-in seller or admin. |
| `/api/protected` | `GET`, `POST` | Yes | Returns the signed-in user's profile on `GET` or validates and echoes a `message` payload with the user's Clerk ID on `POST`. |
| `/api/webhooks/clerk` | `POST` | No (webhook signature) | Verifies Clerk webhook requests and syncs `user.created`, `user.updated`, and `user.deleted` events to the `user` table. |
