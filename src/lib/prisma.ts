import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const rawConnectionString =
  process.env.DATABASE_URL ||
  "postgresql://user:password@localhost:5432/neondb";

const connectionString = rawConnectionString.replace(
  /sslmode=require\b/i,
  "sslmode=verify-full"
);

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);

const cachedPrisma =
  globalForPrisma.prisma &&
  "assessment" in globalForPrisma.prisma &&
  "lifeCoach" in globalForPrisma.prisma &&
  "coachAssignmentRequest" in globalForPrisma.prisma &&
  "blog" in globalForPrisma.prisma &&
  "adminNotificationRead" in globalForPrisma.prisma &&
  "freeResource" in globalForPrisma.prisma &&
  "resourceCategory" in globalForPrisma.prisma &&
  "resourceLike" in globalForPrisma.prisma &&
  "aiSearchDiagnostic" in globalForPrisma.prisma &&
  "aiSearchJobLock" in globalForPrisma.prisma &&
  "aiCrawlerActivity" in globalForPrisma.prisma &&
  "aiSearchQuery" in globalForPrisma.prisma &&
  "aiCitationObservation" in globalForPrisma.prisma &&
  "indexNowSubmission" in globalForPrisma.prisma
    ? globalForPrisma.prisma
    : undefined;

export const prisma =
  cachedPrisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
