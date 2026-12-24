ALTER TABLE "User" ADD COLUMN "username" VARCHAR(30);

CREATE OR REPLACE FUNCTION generate_unique_username(full_name TEXT, user_seed TEXT) RETURNS TEXT AS $$
DECLARE
  base_name TEXT;
  candidate TEXT;
  suffix INTEGER := 0;
BEGIN
  base_name := lower(regexp_replace(coalesce(full_name, 'member'), '[^a-zA-Z0-9]', '', 'g'));
  IF length(base_name) < 3 THEN base_name := 'member'; END IF;
  base_name := left(base_name, 24);
  LOOP
    candidate := CASE WHEN suffix = 0 THEN base_name ELSE left(base_name, 28 - length(suffix::text)) || lpad(suffix::text, 2, '0') END;
    IF candidate NOT IN ('admin','root','support','system','samachitta','moderator')
       AND NOT EXISTS (SELECT 1 FROM "User" u WHERE lower(u."username") = candidate) THEN
      RETURN candidate;
    END IF;
    suffix := suffix + 1;
    IF suffix > 999999 THEN
      candidate := left(base_name, 18) || left(regexp_replace(user_seed, '[^a-zA-Z0-9]', '', 'g'), 10);
      IF NOT EXISTS (SELECT 1 FROM "User" u WHERE lower(u."username") = lower(candidate)) THEN RETURN lower(candidate); END IF;
      suffix := suffix + 1;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  user_row RECORD;
BEGIN
  FOR user_row IN SELECT "id", "name" FROM "User" WHERE "username" IS NULL ORDER BY "id" LOOP
    UPDATE "User" SET "username" = generate_unique_username(user_row."name", user_row."id") WHERE "id" = user_row."id";
  END LOOP;
END;
$$;
ALTER TABLE "User" ALTER COLUMN "username" SET NOT NULL;
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE UNIQUE INDEX "User_username_lower_key" ON "User" (lower("username"));

CREATE TABLE "conversations" (
  "id" TEXT NOT NULL,
  "user_low_id" TEXT NOT NULL,
  "user_high_id" TEXT NOT NULL,
  "created_by_id" TEXT NOT NULL,
  "last_message_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "conversations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "conversations_canonical_pair_check" CHECK ("user_low_id" < "user_high_id")
);
CREATE UNIQUE INDEX "conversations_user_low_id_user_high_id_key" ON "conversations"("user_low_id", "user_high_id");
CREATE INDEX "conversations_user_low_id_last_message_at_idx" ON "conversations"("user_low_id", "last_message_at");
CREATE INDEX "conversations_user_high_id_last_message_at_idx" ON "conversations"("user_high_id", "last_message_at");
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_low_id_fkey" FOREIGN KEY ("user_low_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_high_id_fkey" FOREIGN KEY ("user_high_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "conversation_participants" (
  "id" TEXT NOT NULL,
  "conversation_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "is_pinned" BOOLEAN NOT NULL DEFAULT false,
  "is_muted" BOOLEAN NOT NULL DEFAULT false,
  "is_archived" BOOLEAN NOT NULL DEFAULT false,
  "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_read_at" TIMESTAMP(3),
  CONSTRAINT "conversation_participants_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "conversation_participants_conversation_id_user_id_key" ON "conversation_participants"("conversation_id", "user_id");
CREATE INDEX "conversation_participants_user_id_is_archived_is_pinned_idx" ON "conversation_participants"("user_id", "is_archived", "is_pinned");
ALTER TABLE "conversation_participants" ADD CONSTRAINT "conversation_participants_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "conversation_participants" ADD CONSTRAINT "conversation_participants_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "messages" (
  "id" TEXT NOT NULL,
  "client_message_id" TEXT NOT NULL,
  "conversation_id" TEXT NOT NULL,
  "sender_id" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "reply_to_message_id" TEXT,
  "is_edited" BOOLEAN NOT NULL DEFAULT false,
  "edited_at" TIMESTAMP(3),
  "deleted_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "messages_sender_id_client_message_id_key" ON "messages"("sender_id", "client_message_id");
CREATE INDEX "messages_conversation_id_created_at_id_idx" ON "messages"("conversation_id", "created_at", "id");
CREATE INDEX "messages_sender_id_created_at_idx" ON "messages"("sender_id", "created_at");
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "messages" ADD CONSTRAINT "messages_reply_to_message_id_fkey" FOREIGN KEY ("reply_to_message_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "message_receipts" (
  "id" TEXT NOT NULL,
  "message_id" TEXT NOT NULL,
  "recipient_id" TEXT NOT NULL,
  "delivered_at" TIMESTAMP(3),
  "read_at" TIMESTAMP(3),
  CONSTRAINT "message_receipts_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "message_receipts_message_id_recipient_id_key" ON "message_receipts"("message_id", "recipient_id");
CREATE INDEX "message_receipts_recipient_id_read_at_delivered_at_idx" ON "message_receipts"("recipient_id", "read_at", "delivered_at");
ALTER TABLE "message_receipts" ADD CONSTRAINT "message_receipts_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "message_receipts" ADD CONSTRAINT "message_receipts_recipient_id_fkey" FOREIGN KEY ("recipient_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "user_presence" (
  "user_id" TEXT NOT NULL,
  "last_seen_at" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "user_presence_pkey" PRIMARY KEY ("user_id")
);
ALTER TABLE "user_presence" ADD CONSTRAINT "user_presence_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
