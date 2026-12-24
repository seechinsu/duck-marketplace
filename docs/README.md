# Documentation

This index lists the supporting documents for this repository.

- [API Routes](api-routes.md) lists the HTTP routes under `src/app/api/`, with the methods, sign-in rule and purpose of each one.
- [Bun runtime pilot](bun-pilot.md) covers the S13 Bun 1.4.5 pilot, including build and start evidence, runtime regression checks, remaining live checks, and Node 26 rollback steps.
- [Clerk cutover runbook](clerk-cutover.md) describes applying the `clerk_identity` migration to a new, empty database, along with prerequisites, webhook setup, roles, verification, and rollback.
- [Deploy the production image to AWS ECS](deploy-ecs.md) covers building per-environment `Dockerfile.prod` web images, configuring the ECS web task, health checks and shutdown, and running migrations once per release with a one-off `migrator` task.
- [Glossary](glossary.md) defines terms used in the Prisma schema and the application code.
- [Modernization audit](modernization-audit.md) describes the 2026-11-29 stack audit, including target versions, decisions, defects, tooling and architecture items, the Bun evaluation, and the approved execution plan.

## Keeping this index current

When you add, rename or remove a document in `docs/`, update this list in the same pull request. Keep the list in alphabetical order by title.

## Writing an entry

Link the document's title with a relative path, then say what the document covers in one plain sentence. Leave out details that change often, such as version numbers.
