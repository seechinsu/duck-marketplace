# The Merger runs `make test` to check a resolved merge conflict; generate first because
# the Prisma client in src/generated is git-ignored and missing from a clean checkout.
.PHONY: test
test:
	bun install --frozen-lockfile
	bun run db:generate
	bun run test
