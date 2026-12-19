ALTER TABLE "User"
  ADD COLUMN "phone" TEXT,
  ADD COLUMN "country_code" VARCHAR(2);

ALTER TABLE "Booking"
  ADD COLUMN "scheduled_at" TIMESTAMPTZ(3);

-- Preserve the existing stored wall-clock values as their existing UTC instants.
ALTER TABLE "meetings"
  ALTER COLUMN "start_time" TYPE TIMESTAMPTZ(3) USING "start_time" AT TIME ZONE 'UTC',
  ALTER COLUMN "end_time" TYPE TIMESTAMPTZ(3) USING "end_time" AT TIME ZONE 'UTC';

CREATE TABLE "coach_weekly_availability" (
  "id" TEXT NOT NULL,
  "coach_id" TEXT NOT NULL,
  "day_of_week" INTEGER NOT NULL,
  "start_local" TEXT NOT NULL,
  "end_local" TEXT NOT NULL,
  "break_start_local" TEXT,
  "break_end_local" TEXT,
  "session_minutes" INTEGER NOT NULL DEFAULT 60,
  "timezone" TEXT NOT NULL,
  "max_sessions" INTEGER,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "coach_weekly_availability_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "coach_weekly_availability_coach_id_day_of_week_key"
  ON "coach_weekly_availability"("coach_id", "day_of_week");
CREATE INDEX "coach_weekly_availability_coach_id_is_active_idx"
  ON "coach_weekly_availability"("coach_id", "is_active");
ALTER TABLE "coach_weekly_availability"
  ADD CONSTRAINT "coach_weekly_availability_coach_id_fkey"
  FOREIGN KEY ("coach_id") REFERENCES "life_coaches"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "coach_unavailable_dates" (
  "id" TEXT NOT NULL,
  "coach_id" TEXT NOT NULL,
  "date" DATE NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "coach_unavailable_dates_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "coach_unavailable_dates_coach_id_date_key"
  ON "coach_unavailable_dates"("coach_id", "date");
CREATE INDEX "coach_unavailable_dates_coach_id_date_idx"
  ON "coach_unavailable_dates"("coach_id", "date");
ALTER TABLE "coach_unavailable_dates"
  ADD CONSTRAINT "coach_unavailable_dates_coach_id_fkey"
  FOREIGN KEY ("coach_id") REFERENCES "life_coaches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
