CREATE TYPE "FreeResourceType" AS ENUM ('PDF', 'VIDEO', 'WORKBOOK', 'WORKSHEET', 'EBOOK');
CREATE TYPE "FreeResourceStatus" AS ENUM ('DRAFT', 'PUBLISHED');

CREATE TABLE "resource_categories" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT,
  "thumbnail_drive_id" TEXT,
  "thumbnail_url" TEXT,
  "display_order" INTEGER NOT NULL DEFAULT 0,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "resource_categories_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "resource_categories_name_key" ON "resource_categories"("name");
CREATE UNIQUE INDEX "resource_categories_slug_key" ON "resource_categories"("slug");
CREATE INDEX "resource_categories_is_active_display_order_idx" ON "resource_categories"("is_active", "display_order");

CREATE TABLE "free_resources" (
  "id" TEXT NOT NULL,
  "category_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "short_description" TEXT NOT NULL,
  "detailed_description" TEXT NOT NULL,
  "resource_type" "FreeResourceType" NOT NULL,
  "author" TEXT,
  "benefits" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "usage_instructions" TEXT,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "thumbnail_drive_id" TEXT,
  "thumbnail_url" TEXT,
  "file_drive_id" TEXT,
  "video_url" TEXT,
  "video_source" TEXT,
  "original_file_name" TEXT,
  "mime_type" TEXT,
  "file_size" BIGINT,
  "page_count" INTEGER,
  "duration_seconds" INTEGER,
  "is_downloadable" BOOLEAN NOT NULL DEFAULT true,
  "is_featured" BOOLEAN NOT NULL DEFAULT false,
  "status" "FreeResourceStatus" NOT NULL DEFAULT 'DRAFT',
  "display_order" INTEGER NOT NULL DEFAULT 0,
  "meta_title" TEXT,
  "meta_description" TEXT,
  "primary_keyword" TEXT,
  "secondary_keywords" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "image_alt_text" TEXT,
  "og_title" TEXT,
  "og_description" TEXT,
  "canonical_url" TEXT,
  "is_indexable" BOOLEAN NOT NULL DEFAULT true,
  "created_by" TEXT NOT NULL,
  "published_at" TIMESTAMP(3),
  "view_count" INTEGER NOT NULL DEFAULT 0,
  "download_count" INTEGER NOT NULL DEFAULT 0,
  "like_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "free_resources_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "free_resources_slug_key" ON "free_resources"("slug");
CREATE INDEX "free_resources_category_id_status_display_order_idx" ON "free_resources"("category_id", "status", "display_order");
CREATE INDEX "free_resources_status_published_at_idx" ON "free_resources"("status", "published_at");
CREATE INDEX "free_resources_resource_type_status_idx" ON "free_resources"("resource_type", "status");
ALTER TABLE "free_resources" ADD CONSTRAINT "free_resources_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "resource_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "free_resources" ADD CONSTRAINT "free_resources_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "resource_likes" (
  "id" TEXT NOT NULL,
  "student_id" TEXT NOT NULL,
  "resource_id" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "resource_likes_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "resource_likes_student_id_resource_id_key" ON "resource_likes"("student_id", "resource_id");
CREATE INDEX "resource_likes_student_id_created_at_idx" ON "resource_likes"("student_id", "created_at");
ALTER TABLE "resource_likes" ADD CONSTRAINT "resource_likes_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_likes" ADD CONSTRAINT "resource_likes_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "free_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "resource_views" (
  "id" TEXT NOT NULL,
  "resource_id" TEXT NOT NULL,
  "student_id" TEXT,
  "anonymous_visitor_id" TEXT,
  "viewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "resource_views_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "resource_views_resource_id_viewed_at_idx" ON "resource_views"("resource_id", "viewed_at");
CREATE INDEX "resource_views_student_id_viewed_at_idx" ON "resource_views"("student_id", "viewed_at");
CREATE INDEX "resource_views_anonymous_visitor_id_viewed_at_idx" ON "resource_views"("anonymous_visitor_id", "viewed_at");
ALTER TABLE "resource_views" ADD CONSTRAINT "resource_views_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "free_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_views" ADD CONSTRAINT "resource_views_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "resource_downloads" (
  "id" TEXT NOT NULL,
  "resource_id" TEXT NOT NULL,
  "student_id" TEXT,
  "anonymous_visitor_id" TEXT,
  "downloaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "resource_downloads_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "resource_downloads_resource_id_downloaded_at_idx" ON "resource_downloads"("resource_id", "downloaded_at");
CREATE INDEX "resource_downloads_student_id_downloaded_at_idx" ON "resource_downloads"("student_id", "downloaded_at");
ALTER TABLE "resource_downloads" ADD CONSTRAINT "resource_downloads_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "free_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_downloads" ADD CONSTRAINT "resource_downloads_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "resource_video_progress" (
  "id" TEXT NOT NULL,
  "student_id" TEXT NOT NULL,
  "resource_id" TEXT NOT NULL,
  "progress_seconds" INTEGER NOT NULL DEFAULT 0,
  "duration_seconds" INTEGER NOT NULL DEFAULT 0,
  "is_completed" BOOLEAN NOT NULL DEFAULT false,
  "last_watched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "resource_video_progress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "resource_video_progress_student_id_resource_id_key" ON "resource_video_progress"("student_id", "resource_id");
CREATE INDEX "resource_video_progress_student_id_is_completed_last_watched_at_idx" ON "resource_video_progress"("student_id", "is_completed", "last_watched_at");
ALTER TABLE "resource_video_progress" ADD CONSTRAINT "resource_video_progress_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "resource_video_progress" ADD CONSTRAINT "resource_video_progress_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "free_resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "resource_upload_sessions" (
  "id" TEXT NOT NULL,
  "admin_id" TEXT NOT NULL,
  "session_url" TEXT NOT NULL,
  "file_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "total_bytes" BIGINT NOT NULL,
  "next_offset" BIGINT NOT NULL DEFAULT 0,
  "folder_name" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "resource_upload_sessions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "resource_upload_sessions_admin_id_expires_at_idx" ON "resource_upload_sessions"("admin_id", "expires_at");
ALTER TABLE "resource_upload_sessions" ADD CONSTRAINT "resource_upload_sessions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
