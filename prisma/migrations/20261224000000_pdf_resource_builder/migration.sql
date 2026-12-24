CREATE TYPE "PdfResourceStatus" AS ENUM ('DRAFT', 'GENERATED', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED');

CREATE TABLE "pdf_resource_documents" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "subtitle" TEXT,
  "short_description" TEXT NOT NULL,
  "author" TEXT,
  "category_id" TEXT NOT NULL,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "cover_drive_id" TEXT,
  "thumbnail_drive_id" TEXT,
  "images" JSONB NOT NULL DEFAULT '[]',
  "markdown" TEXT NOT NULL,
  "template" TEXT NOT NULL DEFAULT 'classic',
  "settings" JSONB NOT NULL DEFAULT '{}',
  "status" "PdfResourceStatus" NOT NULL DEFAULT 'DRAFT',
  "is_downloadable" BOOLEAN NOT NULL DEFAULT true,
  "is_featured" BOOLEAN NOT NULL DEFAULT false,
  "file_drive_id" TEXT,
  "file_size" BIGINT,
  "page_count" INTEGER,
  "generated_at" TIMESTAMP(3),
  "resource_id" TEXT,
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "pdf_resource_documents_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "pdf_resource_documents_slug_key" ON "pdf_resource_documents"("slug");
CREATE UNIQUE INDEX "pdf_resource_documents_resource_id_key" ON "pdf_resource_documents"("resource_id");
CREATE INDEX "pdf_resource_documents_status_updated_at_idx" ON "pdf_resource_documents"("status", "updated_at");
CREATE INDEX "pdf_resource_documents_category_id_status_idx" ON "pdf_resource_documents"("category_id", "status");
ALTER TABLE "pdf_resource_documents" ADD CONSTRAINT "pdf_resource_documents_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "resource_categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pdf_resource_documents" ADD CONSTRAINT "pdf_resource_documents_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "pdf_resource_documents" ADD CONSTRAINT "pdf_resource_documents_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "free_resources"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "pdf_resource_versions" (
  "id" TEXT NOT NULL,
  "document_id" TEXT NOT NULL,
  "version" INTEGER NOT NULL,
  "markdown" TEXT NOT NULL,
  "template" TEXT NOT NULL,
  "settings" JSONB NOT NULL,
  "file_drive_id" TEXT NOT NULL,
  "file_size" BIGINT NOT NULL,
  "page_count" INTEGER NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "pdf_resource_versions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "pdf_resource_versions_document_id_version_key" ON "pdf_resource_versions"("document_id", "version");
CREATE INDEX "pdf_resource_versions_document_id_created_at_idx" ON "pdf_resource_versions"("document_id", "created_at");
ALTER TABLE "pdf_resource_versions" ADD CONSTRAINT "pdf_resource_versions_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "pdf_resource_documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;