BEGIN;

-- Clerk is the only identity source, and this migration supports only a new, empty database.
-- Existing rows are never relinked (not by email, not with placeholder IDs) and never changed.
-- Take the lock that ALTER TABLE needs up front, so no insert can land between the check and the
-- schema change. If users already exist, abort and roll back everything. See docs/clerk-cutover.md.
LOCK TABLE "users" IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "users") THEN
    RAISE EXCEPTION 'clerk_identity migration refused: the "users" table is not empty'
      USING HINT = 'Deploy to a new, empty database; no rows were changed. See docs/clerk-cutover.md.';
  END IF;
END
$$;

ALTER TABLE "users" ADD COLUMN "clerkId" TEXT NOT NULL,
                    ADD COLUMN "clerkUpdatedAt" TIMESTAMP(3),
                    ALTER COLUMN "email" DROP NOT NULL,
                    DROP COLUMN "password";
DROP INDEX "users_email_key";
CREATE UNIQUE INDEX "users_clerkId_key" ON "users"("clerkId");

COMMIT;
