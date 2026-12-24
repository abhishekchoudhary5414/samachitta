DROP INDEX IF EXISTS "User_username_lower_key";
DROP INDEX IF EXISTS "User_username_key";
DROP FUNCTION IF EXISTS generate_unique_username(TEXT, TEXT);
ALTER TABLE "User" DROP COLUMN IF EXISTS "username";
