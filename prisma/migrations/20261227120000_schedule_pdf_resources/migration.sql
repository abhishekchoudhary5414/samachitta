ALTER TYPE "PdfResourceStatus" ADD VALUE 'SCHEDULED';

ALTER TABLE "pdf_resource_documents"
ADD COLUMN "scheduled_at" TIMESTAMPTZ(3);

CREATE INDEX "pdf_resource_documents_status_scheduled_at_idx"
ON "pdf_resource_documents"("status", "scheduled_at");
