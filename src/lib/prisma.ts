import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
};

const rawConnectionString =
  process.env.DATABASE_URL ||
  "postgresql://user:password@localhost:5432/neondb";

const connectionString = rawConnectionString.replace(
  /sslmode=require\b/i,
  "sslmode=verify-full"
);

function hasAssessmentMarketingConsentField(client: PrismaClient | undefined): boolean {
  if (!client) return false;
  const runtimeDataModel = (
    client as unknown as {
      _runtimeDataModel?: {
        models?: Record<string, { fields?: Array<{ name: string }> }>;
      };
    }
  )._runtimeDataModel;
  return Boolean(
    runtimeDataModel?.models?.AssessmentAttempt?.fields?.some(
      (field) => field.name === "marketingConsent"
    )
  );
}

function hasAnonymousResourceLikeField(client: PrismaClient | undefined): boolean {
  if (!client) return false;
  const runtimeDataModel = (
    client as unknown as {
      _runtimeDataModel?: {
        models?: Record<string, { fields?: Array<{ name: string }> }>;
      };
    }
  )._runtimeDataModel;
  return Boolean(
    runtimeDataModel?.models?.ResourceLike?.fields?.some(
      (field) => field.name === "anonymousVisitorId"
    )
  );
}

const pool = globalForPrisma.pgPool ?? new Pool({
  connectionString,
  max: Number(process.env.DATABASE_POOL_MAX) || 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
});
const adapter = new PrismaPg(pool);

const cachedPrisma =
  globalForPrisma.prisma &&
  "assessment" in globalForPrisma.prisma &&
  "lifeCoach" in globalForPrisma.prisma &&
  "coachAssignmentRequest" in globalForPrisma.prisma &&
  "blog" in globalForPrisma.prisma &&
  "adminNotificationRead" in globalForPrisma.prisma &&
  "freeResource" in globalForPrisma.prisma &&
  "pdfResourceDocument" in globalForPrisma.prisma &&
  "pdfResourceVersion" in globalForPrisma.prisma &&
  "resourceCategory" in globalForPrisma.prisma &&
  "resourceLike" in globalForPrisma.prisma &&
  "aiSearchDiagnostic" in globalForPrisma.prisma &&
  "aiSearchJobLock" in globalForPrisma.prisma &&
  "aiCrawlerActivity" in globalForPrisma.prisma &&
  "aiSearchQuery" in globalForPrisma.prisma &&
  "aiCitationObservation" in globalForPrisma.prisma &&
  "indexNowSubmission" in globalForPrisma.prisma &&
  hasAnonymousResourceLikeField(globalForPrisma.prisma) &&
  hasAssessmentMarketingConsentField(globalForPrisma.prisma)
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
  globalForPrisma.pgPool = pool;
}
