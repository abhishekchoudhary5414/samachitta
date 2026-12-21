import { isValidGa4PropertyId, isValidSearchConsoleProperty } from "@/lib/analytics/analyticsConfig";

type ApiResult<T> = { status: "not-configured" | "connected" | "error"; checkedAt: string | null; note: string; data: T | null };
type SearchRow = { keys?: string[]; clicks?: number; impressions?: number; ctr?: number; position?: number };

type GscData = {
  property: string;
  clicks: number;
  impressions: number;
  ctr: number | null;
  averagePosition: number | null;
  topQueries: Array<{ query: string; clicks: number; impressions: number; ctr: number; position: number }>;
  topPages: Array<{ page: string; clicks: number; impressions: number; ctr: number; position: number }>;
};

type Ga4Data = {
  propertyId: string;
  activeUsers: number;
  sessions: number;
  engagedSessions: number;
  totalRevenue: number;
  currencyCode: string;
  aiReferralSessions: number;
  aiReferralUsers: number;
  aiLandingPages: Array<{ page: string; sessions: number; activeUsers: number }>;
};

type TokenResult = { access_token?: string; expires_in?: number; error?: string };

let tokenCache: { accessToken: string; expiresAt: number } | null = null;
let reportCache: { expiresAt: number; value: { searchConsole: ApiResult<GscData>; analytics: ApiResult<Ga4Data> } } | null = null;

async function getAccessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) return tokenCache.accessToken;
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN?.trim();
  if (!clientId || !clientSecret || !refreshToken) throw new Error("Google server-side OAuth credentials are not configured.");
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, refresh_token: refreshToken, grant_type: "refresh_token" }),
    cache: "no-store",
    signal: AbortSignal.timeout(7_000),
  });
  const result = await response.json() as TokenResult;
  if (!response.ok || !result.access_token) throw new Error(`Google OAuth token refresh failed (HTTP ${response.status}). Verify that the refresh token has the required Search Console / Analytics scopes.`);
  tokenCache = { accessToken: result.access_token, expiresAt: Date.now() + Math.max(60, result.expires_in || 3600) * 1000 };
  return result.access_token;
}

async function getSearchConsoleReport(): Promise<ApiResult<GscData>> {
  const property = process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY?.trim() || "";
  if (!isValidSearchConsoleProperty(property)) return { status: "not-configured", checkedAt: null, note: "Set GOOGLE_SEARCH_CONSOLE_PROPERTY to an authorized URL-prefix or sc-domain property and provide Google OAuth credentials with Search Console read scope.", data: null };
  try {
    const token = await getAccessToken();
    const end = new Date(Date.now() - 3 * 86_400_000);
    const start = new Date(end.getTime() - 27 * 86_400_000);
    const date = (value: Date) => value.toISOString().slice(0, 10);
    const endpoint = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(property)}/searchAnalytics/query`;
    const request = (dimensions: string[]) => fetch(endpoint, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify({ startDate: date(start), endDate: date(end), ...(dimensions.length ? { dimensions } : {}), rowLimit: dimensions.length ? 25 : 1 }), cache: "no-store", signal: AbortSignal.timeout(8_000) });
    const [totalsResponse, queryRows, pageRows] = await Promise.all([request([]), request(["query"]), request(["page"])]);
    if (!totalsResponse.ok || !queryRows.ok || !pageRows.ok) throw new Error(`Search Console API returned HTTP ${[totalsResponse, queryRows, pageRows].find((response) => !response.ok)?.status ?? 0}. Check the property and OAuth permissions.`);
    const totalRows = (await totalsResponse.json() as { rows?: SearchRow[] }).rows ?? [];
    const queries = (await queryRows.json() as { rows?: SearchRow[] }).rows ?? [];
    const pages = (await pageRows.json() as { rows?: SearchRow[] }).rows ?? [];
    const topQueries = queries.map((row) => ({ query: row.keys?.[0] ?? "", clicks: row.clicks ?? 0, impressions: row.impressions ?? 0, ctr: row.ctr ?? 0, position: row.position ?? 0 }));
    const topPages = pages.map((row) => ({ page: row.keys?.[0] ?? "", clicks: row.clicks ?? 0, impressions: row.impressions ?? 0, ctr: row.ctr ?? 0, position: row.position ?? 0 }));
    const clicks = totalRows.reduce((sum, row) => sum + (row.clicks ?? 0), 0);
    const impressions = totalRows.reduce((sum, row) => sum + (row.impressions ?? 0), 0);
    const weightedPosition = totalRows.reduce((sum, row) => sum + (row.position ?? 0) * (row.impressions ?? 0), 0);
    return { status: "connected", checkedAt: new Date().toISOString(), note: "Authorized Search Console data from the most recent 28-day window ending three days ago. Search generative AI traffic is not separated from standard Search Console data here.", data: { property, clicks, impressions, ctr: impressions ? clicks / impressions : null, averagePosition: impressions ? weightedPosition / impressions : null, topQueries, topPages } };
  } catch (error) {
    return { status: "error", checkedAt: new Date().toISOString(), note: error instanceof Error ? error.message : "Search Console API request failed.", data: null };
  }
}

async function getGa4Report(): Promise<ApiResult<Ga4Data>> {
  const propertyId = process.env.GA4_PROPERTY_ID?.trim() || "";
  if (!isValidGa4PropertyId(propertyId)) return { status: "not-configured", checkedAt: null, note: "Set the numeric GA4_PROPERTY_ID and provide Google OAuth credentials with Analytics read scope. This is separate from the G- measurement ID.", data: null };
  try {
    const token = await getAccessToken();
    const dateRanges = [{ startDate: "30daysAgo", endDate: "yesterday" }];
    const endpoint = `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(propertyId)}:runReport`;
    const summaryResponse = await fetch(endpoint, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ dateRanges, metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "engagedSessions" }, { name: "totalRevenue" }] }),
      cache: "no-store", signal: AbortSignal.timeout(8_000),
    });
    if (!summaryResponse.ok) throw new Error(`GA4 Data API returned HTTP ${summaryResponse.status}. Check GA4 property access and OAuth permissions.`);
    const summary = await summaryResponse.json() as { currencyCode?: string; rows?: Array<{ metricValues?: Array<{ value?: string }> }> };
    const values = summary.rows?.[0]?.metricValues?.map((metric) => Number(metric.value || 0)) ?? [];
    const aiFilter = { orGroup: { expressions: ["chatgpt.com", "chat.openai.com", "gemini.google.com", "perplexity.ai", "copilot.microsoft.com", "claude.ai"].map((domain) => ({ filter: { fieldName: "sessionSource", stringFilter: { matchType: "CONTAINS", value: domain, caseSensitive: false } } })) } };
    const aiResponse = await fetch(endpoint, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ dateRanges, dimensions: [{ name: "landingPagePlusQueryString" }], metrics: [{ name: "sessions" }, { name: "activeUsers" }], dimensionFilter: aiFilter, limit: 50 }),
      cache: "no-store", signal: AbortSignal.timeout(8_000),
    });
    if (!aiResponse.ok) throw new Error(`GA4 AI referral report returned HTTP ${aiResponse.status}.`);
    const ai = await aiResponse.json() as { rows?: Array<{ dimensionValues?: Array<{ value?: string }>; metricValues?: Array<{ value?: string }> }> };
    const aiRows = ai.rows ?? [];
    const total = (column: number) => aiRows.reduce((sum, row) => sum + Number(row.metricValues?.[column]?.value || 0), 0);
    return {
      status: "connected", checkedAt: new Date().toISOString(), note: "Authorized GA4 Data API: general metrics cover the last 30 days through yesterday; AI referral breakdown is an explicit sessionSource hostname filter. GA4 attribution and consent loss may omit referrals.",
      data: {
        propertyId,
        activeUsers: values[0] ?? 0,
        sessions: values[1] ?? 0,
        engagedSessions: values[2] ?? 0,
        totalRevenue: values[3] ?? 0,
        currencyCode: summary.currencyCode || "unavailable",
        aiReferralSessions: total(0),
        aiReferralUsers: total(1),
        aiLandingPages: aiRows.map((row) => ({ page: row.dimensionValues?.[0]?.value || "/", sessions: Number(row.metricValues?.[0]?.value || 0), activeUsers: Number(row.metricValues?.[1]?.value || 0) })),
      },
    };
  } catch (error) {
    return { status: "error", checkedAt: new Date().toISOString(), note: error instanceof Error ? error.message : "GA4 Data API request failed.", data: null };
  }
}

export async function getAuthorizedSearchData() {
  if (reportCache && reportCache.expiresAt > Date.now()) return reportCache.value;
  const [searchConsole, analytics] = await Promise.all([getSearchConsoleReport(), getGa4Report()]);
  const value = { searchConsole, analytics };
  reportCache = { value, expiresAt: Date.now() + 5 * 60_000 };
  return value;
}
