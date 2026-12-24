# Documentation

Supporting documents for this repository. Start with the [root README](../README.md) for setup and commands.

- [Bun runtime pilot](bun-pilot.md): the S13 pilot of Bun 1.4.5, with build and start evidence, the live gate checks still open on the owner, and the Node 26 rollback steps.
- [Clerk cutover runbook](clerk-cutover.md): applying the `clerk_identity` migration to a new, empty database, plus prerequisites, roles, verification and rollback.
- [Deploy the production image to AWS ECS](deploy-ecs.md): building one `Dockerfile.prod` image per environment, configuring the web task, health checks and shutdown, and applying migrations once per release.
- [Modernization audit](modernization-audit.md): the audit of the stack against current versions, its decisions, defects, tooling and architecture items, and the approved execution plan.
