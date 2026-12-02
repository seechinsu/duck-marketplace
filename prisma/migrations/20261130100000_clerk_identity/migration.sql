BEGIN;

ALTER TABLE "users" ADD COLUMN "clerkId" TEXT,
                    ADD COLUMN "clerkUpdatedAt" TIMESTAMP(3);

-- Preserve legacy rows and their foreign keys. Never link them to Clerk by email.
-- To retain an existing account, reconcile its ID using a trusted mapping before sync.
UPDATE "users" SET "clerkId" = 'legacy_' || "id";

ALTER TABLE "users" ALTER COLUMN "clerkId" SET NOT NULL,
                    ALTER COLUMN "email" DROP NOT NULL,
                    DROP COLUMN "password";
DROP INDEX "users_email_key";
CREATE UNIQUE INDEX "users_clerkId_key" ON "users"("clerkId");

COMMIT;
