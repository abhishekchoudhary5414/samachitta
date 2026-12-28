import { NextResponse } from "next/server";
import { google } from "googleapis";
import { getSession } from "@/lib/auth";
import { getAbly } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";
import { getTransporter, verifySmtpConnection } from "@/lib/mail/transporter";
import { getRazorpayConfig } from "@/lib/payment";
import { getGoogleOAuthClient } from "@/lib/google/auth";
import { googleConfig, normalizeGoogleError, oauthConfigured } from "@/lib/google";
import { getIndexNowKey } from "@/lib/seo/indexnow";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type ServiceStatus =
  | "Connected"
  | "Available"
  | "Configured"
  | "Not Configured"
  | "Disabled"
  | "Authentication Failed"
  | "Permission Denied"
  | "Quota Exceeded"
  | "API Disabled"
  | "Property Not Found"
  | "Container Not Found"
  | "Configuration Error"
  | "Unavailable";

type ServiceId =
  | "database"
  | "ably"
  | "smtp"
  | "razorpay"
  | "currency-rates"
  | "google-drive"
  | "google-calendar"
  | "search-console"
  | "analytics-data"
  | "analytics-admin"
  | "tag-manager"
  | "indexnow"
  | "instagram";

type ServiceCategory = "Core" | "Google APIs" | "SEO & Social";

type ServiceResult = {
  id: ServiceId;
  name: string;
  category: ServiceCategory;
  status: ServiceStatus;
  message: string;
  checkType: "connection" | "configuration";
};

type ServiceDefinition = Pick<ServiceResult, "id" | "name" | "category" | "checkType">;
type CheckResult = Pick<ServiceResult, "status" | "message">;

const CHECK_TIMEOUT_MS = 10_000;

function service(
  definition: ServiceDefinition,
  status: ServiceStatus,
  message: string,
): ServiceResult {
  return { ...definition, status, message };
}

function withTimeout<T>(promise: Promise<T>, timeoutMs = CHECK_TIMEOUT_MS): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      timer = setTimeout(() => reject(new Error("API_HEALTH_CHECK_TIMEOUT")), timeoutMs);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

async function runCheck(
  definition: ServiceDefinition,
  check: () => Promise<CheckResult>,
): Promise<ServiceResult> {
  try {
    const result = await withTimeout(check());
    return { ...definition, ...result };
  } catch (error) {
    const timedOut = error instanceof Error && error.message === "API_HEALTH_CHECK_TIMEOUT";
    return service(
      definition,
      "Unavailable",
      timedOut ? "The connection check timed out." : "The connection check failed. Review the service configuration.",
    );
  }
}

function googleFailure(error: unknown): CheckResult {
  const { code } = normalizeGoogleError(error);
  switch (code) {
    case "AUTHENTICATION_FAILED":
      return { status: "Authentication Failed", message: "Google OAuth authentication failed. Verify the refresh token." };
    case "PERMISSION_DENIED":
      return { status: "Permission Denied", message: "The Google OAuth account lacks access to this service or resource." };
    case "QUOTA_EXCEEDED":
      return { status: "Quota Exceeded", message: "The Google API quota or rate limit was reached. Retry later." };
    case "API_DISABLED":
      return { status: "API Disabled", message: "Enable this Google API in the associated Google Cloud project." };
    case "CONFIGURATION_ERROR":
      return { status: "Configuration Error", message: "The configured Google property or resource is invalid." };
    default:
      return { status: "Unavailable", message: "The Google API request failed. Review the service configuration." };
  }
}

async function runGoogleCheck(
  definition: ServiceDefinition,
  check: () => Promise<CheckResult>,
): Promise<ServiceResult> {
  try {
    const result = await withTimeout(check());
    return { ...definition, ...result };
  } catch (error) {
    return { ...definition, ...googleFailure(error) };
  }
}

function httpFailure(status: number, serviceName: string): CheckResult {
  if (status === 401) return { status: "Authentication Failed", message: `${serviceName} rejected the configured credentials.` };
  if (status === 403) return { status: "Permission Denied", message: `The configured credentials do not have access to ${serviceName}.` };
  if (status === 429) return { status: "Quota Exceeded", message: `${serviceName} rate limit was reached. Retry later.` };
  return { status: "Unavailable", message: `${serviceName} returned HTTP ${status}.` };
}

function googleDefinitions(): ServiceDefinition[] {
  return [
    { id: "google-drive", name: "Google Drive", category: "Google APIs", checkType: "connection" },
    { id: "google-calendar", name: "Google Calendar", category: "Google APIs", checkType: "connection" },
    { id: "search-console", name: "Google Search Console", category: "Google APIs", checkType: "connection" },
    { id: "analytics-data", name: "Google Analytics Data API", category: "Google APIs", checkType: "connection" },
    { id: "analytics-admin", name: "Google Analytics Admin API", category: "Google APIs", checkType: "connection" },
    { id: "tag-manager", name: "Google Tag Manager API", category: "Google APIs", checkType: "connection" },
  ];
}

async function checkGoogleServices(): Promise<ServiceResult[]> {
  const config = googleConfig();
  const definitions = googleDefinitions();
  const propertyConfigs: Partial<Record<ServiceId, boolean>> = {
    "search-console": Boolean(config.searchConsoleProperty),
    "analytics-data": /^\d+$/.test(config.ga4PropertyId),
    "analytics-admin": /^\d+$/.test(config.ga4PropertyId),
    "tag-manager": Boolean(config.gtmId),
  };
  const definitionById = new Map(definitions.map((definition) => [definition.id, definition]));
  const unconfigured = definitions.filter((definition) => propertyConfigs[definition.id] === false);
  const oauthServices = definitions.filter((definition) => propertyConfigs[definition.id] !== false);

  const unconfiguredResults = unconfigured.map((definition) =>
    service(definition, "Not Configured", "The required property or container ID is not configured."),
  );
  if (!oauthConfigured()) {
    return [
      ...unconfiguredResults,
      ...oauthServices.map((definition) =>
        service(definition, "Not Configured", "Centralized Google OAuth credentials are missing."),
      ),
    ];
  }

  let auth;
  try {
    auth = await withTimeout(getGoogleOAuthClient());
  } catch (error) {
    const result = googleFailure(error);
    return [
      ...unconfiguredResults,
      ...oauthServices.map((definition) => ({ ...definition, ...result })),
    ];
  }

  const checks: Promise<ServiceResult>[] = [];
  const add = (id: ServiceId, check: () => Promise<CheckResult>) => {
    const definition = definitionById.get(id);
    if (definition && propertyConfigs[id] !== false) checks.push(runGoogleCheck(definition, check));
  };

  add("google-drive", async () => {
    await google.drive({ version: "v3", auth }).about.get({ fields: "user(permissionId)" });
    return { status: "Connected", message: "A read-only Drive API request succeeded." };
  });
  add("google-calendar", async () => {
    await google.calendar({ version: "v3", auth }).events.list({
      calendarId: process.env.GOOGLE_CALENDAR_ID?.trim() || "primary",
      maxResults: 1,
      fields: "items(id)",
    });
    return { status: "Connected", message: "A read-only Calendar API request succeeded." };
  });
  add("search-console", async () => {
    const property = config.searchConsoleProperty;
    const result = await google.webmasters({ version: "v3", auth }).sites.list();
    const accessible = (result.data.siteEntry || []).some((site) => site.siteUrl === property);
    return accessible
      ? { status: "Connected", message: "The configured Search Console property is accessible." }
      : { status: "Property Not Found", message: "The OAuth account cannot access the configured Search Console property." };
  });
  add("analytics-data", async () => {
    await google.analyticsdata({ version: "v1beta", auth }).properties.runReport({
      property: `properties/${config.ga4PropertyId}`,
      requestBody: {
        dateRanges: [{ startDate: "7daysAgo", endDate: "yesterday" }],
        metrics: [{ name: "activeUsers" }],
        limit: "1",
      },
    });
    return { status: "Connected", message: "A read-only Analytics Data API report succeeded." };
  });
  add("analytics-admin", async () => {
    await google.analyticsadmin({ version: "v1beta", auth }).properties.get({
      name: `properties/${config.ga4PropertyId}`,
    });
    return { status: "Connected", message: "The configured Analytics property is accessible." };
  });
  add("tag-manager", async () => {
    const api = google.tagmanager({ version: "v2", auth });
    const accountResponse = await api.accounts.list();
    const accounts = accountResponse.data.account || [];
    const containers = await Promise.all(
      accounts
        .filter((account) => account.accountId)
        .map(async (account) => {
          const response = await api.accounts.containers.list({ parent: `accounts/${account.accountId}` });
          return response.data.container || [];
        }),
    );
    const matches = containers.flat().some((container) => container.publicId === config.gtmId);
    return matches
      ? { status: "Connected", message: "The configured GTM container is accessible." }
      : { status: "Container Not Found", message: "The OAuth account cannot access the configured GTM container." };
  });

  return [...unconfiguredResults, ...await Promise.all(checks)];
}

async function checkRazorpay(definition: ServiceDefinition): Promise<ServiceResult> {
  const { keyId, keySecret, isConfigured } = getRazorpayConfig();
  if (!isConfigured) return service(definition, "Not Configured", "Razorpay server credentials are missing.");

  return runCheck(definition, async () => {
    const response = await fetch("https://api.razorpay.com/v1/orders?count=1", {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    await response.text();
    return response.ok
      ? { status: "Connected", message: "A read-only Razorpay API request succeeded." }
      : httpFailure(response.status, "Razorpay");
  });
}

async function checkCurrencyRates(definition: ServiceDefinition): Promise<ServiceResult> {
  return runCheck(definition, async () => {
    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      cache: "no-store",
      signal: AbortSignal.timeout(CHECK_TIMEOUT_MS),
    });
    if (!response.ok) return httpFailure(response.status, "Currency rates provider");
    const data = (await response.json()) as { result?: string; rates?: Record<string, number> };
    return data.result === "success" && data.rates
      ? { status: "Connected", message: "A read-only exchange-rate request succeeded." }
      : { status: "Unavailable", message: "The exchange-rate provider returned an invalid response." };
  });
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const databaseDefinition: ServiceDefinition = {
    id: "database",
    name: "PostgreSQL",
    category: "Core",
    checkType: "connection",
  };
  const ablyDefinition: ServiceDefinition = {
    id: "ably",
    name: "Ably Realtime",
    category: "Core",
    checkType: "connection",
  };
  const smtpDefinition: ServiceDefinition = {
    id: "smtp",
    name: "SMTP Email",
    category: "Core",
    checkType: "connection",
  };
  const razorpayDefinition: ServiceDefinition = {
    id: "razorpay",
    name: "Razorpay",
    category: "Core",
    checkType: "connection",
  };
  const currencyDefinition: ServiceDefinition = {
    id: "currency-rates",
    name: "Currency Rates",
    category: "Core",
    checkType: "connection",
  };

  const [database, ably, smtp, razorpay, currencyRates, googleServices] = await Promise.all([
    !process.env.DATABASE_URL?.trim()
      ? Promise.resolve(service(databaseDefinition, "Not Configured", "DATABASE_URL is missing."))
      : runCheck(databaseDefinition, async () => {
          await prisma.$queryRaw`SELECT 1`;
          return { status: "Available", message: "A database connectivity query succeeded." };
        }),
    !process.env.ABLY_API_KEY?.trim()
      ? Promise.resolve(service(ablyDefinition, "Not Configured", "ABLY_API_KEY is missing."))
      : runCheck(ablyDefinition, async () => {
          await getAbly().time();
          return { status: "Connected", message: "Ably returned a successful realtime service response." };
        }),
    !getTransporter()
      ? Promise.resolve(service(smtpDefinition, "Not Configured", "SMTP host and credentials are missing or use a placeholder."))
      : runCheck(smtpDefinition, async () => {
          const result = await verifySmtpConnection();
          return result.ok
            ? { status: "Connected", message: "SMTP server connection verified." }
            : { status: "Unavailable", message: "SMTP connection failed. Review the server configuration." };
        }),
    checkRazorpay(razorpayDefinition),
    checkCurrencyRates(currencyDefinition),
    checkGoogleServices(),
  ]);

  const indexNowDefinition: ServiceDefinition = {
    id: "indexnow",
    name: "IndexNow",
    category: "SEO & Social",
    checkType: "configuration",
  };
  const indexNowStatus = process.env.INDEXNOW_ENABLED === "false"
    ? service(indexNowDefinition, "Disabled", "IndexNow submissions are explicitly disabled.")
    : getIndexNowKey()
      ? service(indexNowDefinition, "Configured", "Key is configured. No probe was sent because it would submit URLs to search engines.")
      : service(indexNowDefinition, "Not Configured", "A valid INDEXNOW_KEY is not configured.");

  const instagramDefinition: ServiceDefinition = {
    id: "instagram",
    name: "Instagram Metadata",
    category: "SEO & Social",
    checkType: "configuration",
  };
  const instagramToken = process.env.INSTAGRAM_ACCESS_TOKEN?.trim() || process.env.FACEBOOK_APP_TOKEN?.trim();
  const instagramStatus = instagramToken
    ? service(instagramDefinition, "Configured", "An access token is configured. No generic health probe is available without a post URL.")
    : service(instagramDefinition, "Not Configured", "No access token is configured; public metadata fallback remains available.");

  return NextResponse.json(
    {
      checkedAt: new Date().toISOString(),
      services: [database, ably, smtp, razorpay, currencyRates, ...googleServices, indexNowStatus, instagramStatus],
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
