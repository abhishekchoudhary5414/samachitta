import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getPublicAnalyticsConfig } from "@/lib/analytics/analyticsConfig";
import { getSitemapDescriptors } from "@/lib/dynamic-sitemaps";
import { getCityLandingLocationCount, getCityLandingLocations } from "@/lib/city-landing";
import { isValidGa4PropertyId, isValidSearchConsoleProperty } from "@/lib/analytics/analyticsConfig";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const requestTimestamps = new Map<string, number[]>();
const MAX_DIAGNOSTICS_PER_MINUTE = 6;

function isAllowedProductionOrigin(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" || !["samachitta.com", "www.samachitta.com"].includes(parsed.hostname)) return null;
    return new URL(`${parsed.origin}/`);
  } catch {
    return null;
  }
}

async function getPublicResponse(origin: URL, path: string) {
  try {
    const response = await fetch(new URL(path, origin), {
      method: "GET",
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
      headers: { Accept: path.endsWith(".txt") || path.endsWith(".xml") ? "text/plain, application/xml" : "text/html" },
    });
    const contentType = response.headers.get("content-type") || "";
    const contentLength = Number(response.headers.get("content-length") || 0);
    let body = "";
    if (response.ok && contentLength <= 1_500_000) body = (await response.text()).slice(0, 1_500_000);
    return { status: response.status, ok: response.ok, contentType, body };
  } catch {
    return { status: null, ok: false, contentType: "", body: "" };
  }
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = Date.now();
  const history = (requestTimestamps.get(session.userId) || []).filter((timestamp) => now - timestamp < 60_000);
  if (history.length >= MAX_DIAGNOSTICS_PER_MINUTE) {
    return NextResponse.json({ error: "Diagnostics are rate limited. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  }
  history.push(now);
  requestTimestamps.set(session.userId, history);

  const config = getPublicAnalyticsConfig();
  const googleConfigured = config.googleVerificationConfigured;
  const bingConfigured = config.bingVerificationConfigured;
  const origin = isAllowedProductionOrigin(config.siteUrl);
  const [home, robots, sitemap, llms, llmsFull, llmsFullAlias, sitemapFiles] = origin
    ? await Promise.all([
        getPublicResponse(origin, "/"),
        getPublicResponse(origin, "/robots.txt"),
        getPublicResponse(origin, "/sitemap.xml"),
        getPublicResponse(origin, "/llms.txt"),
        getPublicResponse(origin, "/llms-full.txt"),
        getPublicResponse(origin, "/llms.full.txt"),
        getSitemapDescriptors().catch(() => []),
      ])
    : [null, null, null, null, null, null, await getSitemapDescriptors().catch(() => [])] as const;

  const html = home?.body || "";
  const aiCrawlerDirectives = (robots?.body || "").split(/\r?\n/).filter((line) =>
    /^(user-agent:\s*(OAI-SearchBot|ChatGPT-User|Google-Extended|GPTBot|Claude-SearchBot|ClaudeBot|PerplexityBot|Googlebot|Bingbot)|allow:|disallow:)/i.test(line.trim()),
  ).slice(0, 60);
  const googleTagDetected = googleConfigured && html.includes(`name="google-site-verification" content="${process.env.GOOGLE_SITE_VERIFICATION?.trim()}"`);
  const bingTagDetected = bingConfigured && html.includes(`name="msvalidate.01" content="${process.env.BING_SITE_VERIFICATION?.trim()}"`);
  const gtmScriptDetected = Boolean(config.gtmId && html.includes(`googletagmanager.com/gtm.js?id=${config.gtmId}`));
  const officialChecksWereRun = Boolean(origin);
  const googleApiCredentialsPresent = Boolean(
    isValidSearchConsoleProperty(process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY || "") &&
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim() &&
    process.env.GOOGLE_REFRESH_TOKEN?.trim(),
  );
  const ga4CredentialsPresent = Boolean(
    isValidGa4PropertyId(process.env.GA4_PROPERTY_ID || "") &&
    process.env.GOOGLE_CLIENT_ID?.trim() &&
    process.env.GOOGLE_CLIENT_SECRET?.trim() &&
    process.env.GOOGLE_REFRESH_TOKEN?.trim(),
  );
  const bingApiKeyPresent = Boolean(process.env.BING_WEBMASTER_API_KEY?.trim());
  const [publishedCategories, publishedIndexableCourseCount, sitemapCityFileCount] = await Promise.all([
    (await import("@/lib/prisma")).prisma.courseCategory.count({ where: { isPublished: true } }),
    (await import("@/lib/prisma")).prisma.course.count({ where: { isPublished: true, isArchived: false, noIndex: false } }),
    Promise.resolve(sitemapFiles.filter((file) => file.path.startsWith("/sitemaps/cities/")).length),
  ]);
  const cityLocations = getCityLandingLocations();
  const countryCount = new Set(cityLocations.map((location) => location.countrySlug)).size;
  const stateCount = new Set(cityLocations.map((location) => `${location.countrySlug}/${location.stateSlug}`)).size;

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    productionOriginChecked: officialChecksWereRun,
    integrations: {
      searchConsole: {
        configured: googleConfigured,
        status: googleConfigured ? (googleTagDetected ? "installed" : "configured") : "not-configured",
        tagDetected: Boolean(googleTagDetected),
        ownership: "not-verified",
        portalUrl: "https://search.google.com/search-console",
        note: officialChecksWereRun ? "Verification tag checked in public homepage HTML; ownership requires confirmation in Search Console." : "Production origin check is unavailable from this deployment.",
      },
      tagManager: {
        configured: Boolean(config.gtmId),
        containerId: config.gtmId,
        status: !config.gtmId ? "not-configured" : gtmScriptDetected ? "installed" : "configured-consent-gated",
        scriptDetected: gtmScriptDetected,
        portalUrl: "https://tagmanager.google.com/",
        note: "GTM loads on public pages only after analytics consent. A server-side HTML check cannot confirm consented browser execution.",
      },
      analytics: {
        configured: Boolean(config.gaMeasurementId),
        measurementId: config.gaMeasurementId,
        status: config.gaMeasurementId ? (config.gtmId ? "configured-via-gtm" : "configured") : "not-configured",
        portalUrl: "https://analytics.google.com/",
        note: config.gaMeasurementId ? "Measurement ID is available for a GA4 tag in GTM. No separate gtag tracker is installed." : "GA4 Measurement ID is not configured; no identifier was inferred.",
      },
      bing: {
        configured: bingConfigured,
        status: bingConfigured ? (bingTagDetected ? "installed" : "configured") : "not-configured",
        tagDetected: Boolean(bingTagDetected),
        ownership: "not-verified",
        portalUrl: "https://www.bing.com/webmasters/",
        note: officialChecksWereRun ? "Verification tag checked in public homepage HTML; ownership requires confirmation in Bing Webmaster Tools." : "Production origin check is unavailable from this deployment.",
      },
      searchConsoleApi: { connected: false, credentialsPresent: googleApiCredentialsPresent, status: googleApiCredentialsPresent ? "not-tested" : "not-configured", note: googleApiCredentialsPresent ? "Credentials are present but API authorization has not been tested or connected." : "Set the property and server-side OAuth credentials to prepare API access." },
      analyticsDataApi: { connected: false, credentialsPresent: ga4CredentialsPresent, status: ga4CredentialsPresent ? "not-tested" : "not-configured", note: ga4CredentialsPresent ? "Credentials are present but GA4 Data API authorization has not been tested or connected." : "Set a numeric GA4_PROPERTY_ID and server-side OAuth credentials to prepare API access." },
      bingWebmasterApi: { connected: false, credentialsPresent: bingApiKeyPresent, status: bingApiKeyPresent ? "not-tested" : "not-configured", note: bingApiKeyPresent ? "The API key is present but API authorization has not been tested or connected." : "Set BING_WEBMASTER_API_KEY on the server to prepare API access." },
    },
    publicChecks: {
      homepage: { status: home?.status ?? null, available: Boolean(home?.ok) },
      robots: { status: robots?.status ?? null, available: Boolean(robots?.ok), sitemapReference: Boolean(robots?.body.includes("/sitemap.xml")), aiCrawlerDirectives },
      sitemap: { status: sitemap?.status ?? null, available: Boolean(sitemap?.ok), isIndex: Boolean(sitemap?.body.includes("<sitemapindex")), xmlLooksValid: Boolean(sitemap?.ok && sitemap.contentType.includes("xml") && sitemap.body.includes("<sitemapindex") && sitemap.body.includes("</sitemapindex>")), childFiles: sitemapFiles.length, cityFiles: sitemapCityFileCount, files: sitemapFiles.map((file) => file.path) },
      llmsTxt: { status: llms?.status ?? null, available: Boolean(llms?.ok), contentType: llms?.contentType || null, bytes: llms?.body.length ?? null },
      llmsFullTxt: { status: llmsFull?.status ?? null, available: Boolean(llmsFull?.ok), contentType: llmsFull?.contentType || null, bytes: llmsFull?.body.length ?? null },
      llmsFullAlias: { status: llmsFullAlias?.status ?? null, available: Boolean(llmsFullAlias?.ok), contentType: llmsFullAlias?.contentType || null, bytes: llmsFullAlias?.body.length ?? null },
    },
    counts: {
      locations: getCityLandingLocationCount(),
      countries: countryCount,
      states: stateCount,
      publishedCategories,
      indexableCourses: publishedIndexableCourseCount,
      possibleCityCategoryCombinations: getCityLandingLocationCount() * publishedCategories,
    },
  }, { headers: { "Cache-Control": "no-store" } });
}
