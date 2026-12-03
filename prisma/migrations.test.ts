// Runs the committed migration SQL against a disposable in-process Postgres (PGlite): no network DB.
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const migrationsDir = new URL('./migrations/', import.meta.url);
const BASELINE = '0_init';
const DATA_INTEGRITY = '20261129204038_data_integrity';
const CLERK_IDENTITY = '20261130100000_clerk_identity';

function migration(name: string) {
  return readFileSync(new URL(`${name}/migration.sql`, migrationsDir), 'utf8');
}

async function usersSchema(db: PGlite) {
  const { rows: columns } = await db.query<{ name: string; type: string; nullable: string }>(
    `SELECT column_name AS name, data_type AS type, is_nullable AS nullable
       FROM information_schema.columns WHERE table_name = 'users' ORDER BY column_name`,
  );
  const { rows: indexes } = await db.query<{ indexname: string; indexdef: string }>(
    `SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users' ORDER BY indexname`,
  );
  return {
    columns: Object.fromEntries(columns.map(({ name, ...rest }) => [name, rest])),
    indexes: Object.fromEntries(indexes.map(({ indexname, indexdef }) => [indexname, indexdef])),
  };
}

it('orders clerk_identity after the baseline and data_integrity migrations', () => {
  const names = readdirSync(migrationsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .sort();
  expect(names.slice(0, 3)).toEqual([BASELINE, DATA_INTEGRITY, CLERK_IDENTITY]);
});

describe('clerk_identity migration', () => {
  let db: PGlite;

  beforeEach(async () => {
    db = new PGlite();
    await db.exec(migration(BASELINE));
    await db.exec(migration(DATA_INTEGRITY));
  }, 30_000);

  afterEach(async () => {
    await db.close();
  });

  it('migrates an empty database to the Clerk identity schema', async () => {
    await db.exec(migration(CLERK_IDENTITY));

    const { columns, indexes } = await usersSchema(db);
    expect(columns.clerkId).toEqual({ type: 'text', nullable: 'NO' });
    expect(columns.clerkUpdatedAt).toEqual({
      type: 'timestamp without time zone',
      nullable: 'YES',
    });
    expect(columns.email).toEqual({ type: 'text', nullable: 'YES' });
    expect(columns).not.toHaveProperty('password');
    expect(indexes).not.toHaveProperty('users_email_key');
    expect(indexes.users_clerkId_key).toBe(
      'CREATE UNIQUE INDEX "users_clerkId_key" ON public.users USING btree ("clerkId")',
    );

    // Synthetic rows only: users without email are allowed, and a Clerk ID maps to one row.
    const insert = `INSERT INTO "users" ("id", "clerkId", "updatedAt") VALUES ($1, $2, now())`;
    await db.query(insert, ['local-1', 'user_synthetic']);
    await expect(db.query(insert, ['local-2', 'user_synthetic'])).rejects.toThrow(
      'users_clerkId_key',
    );
    await expect(
      db.query(`INSERT INTO "users" ("id", "updatedAt") VALUES ('local-3', now())`),
    ).rejects.toThrow('clerkId');
  });

  it('refuses to run when users exist, leaving the row and schema untouched', async () => {
    await db.query(
      `INSERT INTO "users" ("id", "email", "password", "name", "role", "updatedAt")
       VALUES ('legacy-1', 'legacy@example.test', 'not-a-real-hash', 'Legacy', 'SELLER', now())`,
    );
    const before = await db.query('SELECT * FROM "users"');
    const schemaBefore = await usersSchema(db);

    await expect(db.exec(migration(CLERK_IDENTITY))).rejects.toThrow(
      'clerk_identity migration refused: the "users" table is not empty',
    );
    // The failed statement leaves its transaction aborted; end it as a migration runner would.
    await db.exec('ROLLBACK');

    expect((await db.query('SELECT * FROM "users"')).rows).toEqual(before.rows);
    expect(await usersSchema(db)).toEqual(schemaBefore);
    expect(schemaBefore.columns).toHaveProperty('password');
    expect(schemaBefore.columns).not.toHaveProperty('clerkId');
  });
});
