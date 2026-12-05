# Development image: runs `bun run dev` against the Compose PostgreSQL service.
# The production ECS image arrives in step S8; see docs/modernization-audit.md.
# Base tag is pinned to .nvmrc (26.13.1) so the container matches local and CI Node.
FROM node:26.13.1-slim

# NEXT_PUBLIC_* values are inlined into the client bundle at build/compile time.
ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}

WORKDIR /app

# Prisma 7 with @prisma/adapter-pg has no native query engine: queries run through
# node-postgres, and the generated client (src/generated/prisma) is TypeScript/WASM.
# OpenSSL is therefore not required the way the Prisma 5 engine binaries were, but it
# has not been verified against a built image here; keep it (cheap, and it also gives
# the openssl CLI for debugging TLS) until an image build proves it can be dropped.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

# Bun is the package manager (pinned to match package.json "packageManager" and CI).
RUN npm install --global bun@1.4.5

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
# Prisma 7 generates the client into src/generated/prisma (gitignored, excluded from the
# build context by .dockerignore), so it must be generated inside the image.
RUN bunx prisma generate

EXPOSE 3000
CMD ["bun", "run", "dev"]
