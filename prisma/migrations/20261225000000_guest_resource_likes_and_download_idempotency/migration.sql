-- Preserve existing student likes while allowing anonymous visitor likes.
ALTER TABLE "resource_likes" ALTER COLUMN "student_id" DROP NOT NULL;
ALTER TABLE "resource_likes" ADD COLUMN "anonymous_visitor_id" TEXT;
CREATE UNIQUE INDEX "resource_likes_anonymous_visitor_id_resource_id_key"
  ON "resource_likes"("anonymous_visitor_id", "resource_id");
CREATE INDEX "resource_likes_anonymous_visitor_id_created_at_idx"
  ON "resource_likes"("anonymous_visitor_id", "created_at");
ALTER TABLE "resource_likes"
  ADD CONSTRAINT "resource_likes_identity_check"
  CHECK (("student_id" IS NOT NULL AND "anonymous_visitor_id" IS NULL)
      OR ("student_id" IS NULL AND "anonymous_visitor_id" IS NOT NULL));

-- An idempotency key makes retries of the same issued download URL safe.
ALTER TABLE "resource_downloads" ADD COLUMN "event_key" TEXT;
CREATE UNIQUE INDEX "resource_downloads_event_key_key"
  ON "resource_downloads"("event_key");
