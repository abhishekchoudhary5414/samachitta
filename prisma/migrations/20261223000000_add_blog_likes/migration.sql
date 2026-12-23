ALTER TABLE "blogs" ADD COLUMN "like_count" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "blog_likes" (
  "id" TEXT NOT NULL,
  "blog_id" TEXT NOT NULL,
  "user_id" TEXT,
  "guest_id" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "blog_likes_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "blog_likes_identity_check" CHECK (("user_id" IS NOT NULL AND "guest_id" IS NULL) OR ("user_id" IS NULL AND "guest_id" IS NOT NULL))
);

CREATE UNIQUE INDEX "blog_likes_user_id_blog_id_key" ON "blog_likes"("user_id", "blog_id");
CREATE UNIQUE INDEX "blog_likes_guest_id_blog_id_key" ON "blog_likes"("guest_id", "blog_id");
CREATE INDEX "blog_likes_blog_id_created_at_idx" ON "blog_likes"("blog_id", "created_at");
CREATE INDEX "blog_likes_user_id_created_at_idx" ON "blog_likes"("user_id", "created_at");

ALTER TABLE "blog_likes" ADD CONSTRAINT "blog_likes_blog_id_fkey" FOREIGN KEY ("blog_id") REFERENCES "blogs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "blog_likes" ADD CONSTRAINT "blog_likes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;