import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'bun prisma/seed.ts',
  },
  datasource: {
    // Not env(): it throws when unset, and `prisma generate` must work without a database (CI, Docker build).
    url: process.env.DATABASE_URL ?? '',
  },
});
