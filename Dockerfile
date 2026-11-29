# Development image (production ECS image arrives in step S8; see docs/modernization-audit.md).
FROM node:26-slim

ARG NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
ENV NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=${NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY}

WORKDIR /app

# Prisma 5 engines need OpenSSL; slim images do not ship it.
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*

# Bun is the package manager (pinned to match package.json "packageManager").
RUN npm install --global bun@1.4.5

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN bunx prisma generate

EXPOSE 3000
CMD ["bun", "run", "dev"]
