CREATE TABLE "ai_search_diagnostics" (
  "id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "results" JSONB NOT NULL,
  "checked_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_search_diagnostics_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ai_search_diagnostics_platform_checked_at_idx" ON "ai_search_diagnostics"("platform", "checked_at");

CREATE TABLE "ai_search_job_locks" (
  "id" TEXT NOT NULL,
  "locked_until" TIMESTAMPTZ(6) NOT NULL,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_search_job_locks_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ai_crawler_activity" (
  "id" TEXT NOT NULL,
  "crawler_token" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "user_agent_token" TEXT NOT NULL,
  "identity_status" TEXT NOT NULL DEFAULT 'UNVERIFIED',
  "response_status" INTEGER,
  "response_time_ms" INTEGER,
  "request_count" INTEGER NOT NULL DEFAULT 1,
  "bucket_start" TIMESTAMPTZ(6) NOT NULL,
  "last_observed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "source" TEXT NOT NULL DEFAULT 'LOG_INGEST',
  CONSTRAINT "ai_crawler_activity_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ai_crawler_activity_crawler_token_path_bucket_start_identity_status_key" ON "ai_crawler_activity"("crawler_token", "path", "bucket_start", "identity_status");
CREATE INDEX "ai_crawler_activity_platform_bucket_start_idx" ON "ai_crawler_activity"("platform", "bucket_start");
CREATE INDEX "ai_crawler_activity_path_bucket_start_idx" ON "ai_crawler_activity"("path", "bucket_start");

CREATE TABLE "ai_search_queries" (
  "id" TEXT NOT NULL,
  "query" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL,
  CONSTRAINT "ai_search_queries_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ai_search_queries_query_key" ON "ai_search_queries"("query");
CREATE INDEX "ai_search_queries_enabled_idx" ON "ai_search_queries"("enabled");

CREATE TABLE "ai_citation_observations" (
  "id" TEXT NOT NULL,
  "query_id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "method" TEXT NOT NULL,
  "brand_mentioned" BOOLEAN NOT NULL DEFAULT FALSE,
  "site_cited" BOOLEAN NOT NULL DEFAULT FALSE,
  "cited_url" TEXT,
  "evidence" TEXT,
  "model_interface" TEXT,
  "search_location" TEXT,
  "observed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ai_citation_observations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ai_citation_observations_query_id_fkey" FOREIGN KEY ("query_id") REFERENCES "ai_search_queries"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ai_citation_observations_platform_observed_at_idx" ON "ai_citation_observations"("platform", "observed_at");
CREATE INDEX "ai_citation_observations_query_id_observed_at_idx" ON "ai_citation_observations"("query_id", "observed_at");

CREATE TABLE "indexnow_submissions" (
  "id" TEXT NOT NULL,
  "url" TEXT NOT NULL,
  "status_code" INTEGER,
  "response" VARCHAR(500),
  "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "indexnow_submissions_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "indexnow_submissions_url_submitted_at_idx" ON "indexnow_submissions"("url", "submitted_at");
