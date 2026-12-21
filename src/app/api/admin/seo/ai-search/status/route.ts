import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { runAiSearchDiagnostics } from "@/lib/seo/aiSearchDiagnostics";
import { AI_CRAWLERS } from "@/data/seo/aiCrawlers";
import { getIndexNowKey, isIndexNowEnabled } from "@/lib/seo/indexnow";
import { getAuthorizedSearchData } from "@/lib/seo/authorizedSearchData";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const refreshes = new Map<string, number[]>();
const RATE_LIMIT = 4;

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const search = new URL(request.url).searchParams;
  const range = search.get("range") || "30";
  const rangeDays = range === "today" ? 1 : ["7", "30", "90"].includes(range) ? Number(range) : 30;
  const fromValue = range === "custom" ? new Date(search.get("from") || "") : null;
  const toValue = range === "custom" ? new Date(search.get("to") || "") : null;
  const validCustom = Boolean(fromValue && toValue && Number.isFinite(fromValue.getTime()) && Number.isFinite(toValue.getTime()) && fromValue <= toValue && toValue.getTime() <= Date.now() && toValue.getTime() - fromValue.getTime() <= 366 * 24 * 60 * 60_000);
  if (range === "custom" && !validCustom) return NextResponse.json({ error: "Custom dates must be valid, not future dated, and no more than 366 days apart." }, { status: 400 });
  const since = range === "today"
    ? new Date(new Date().setHours(0, 0, 0, 0))
    : validCustom ? fromValue as Date : new Date(Date.now() - rangeDays * 24 * 60 * 60_000);
  const until = validCustom ? toValue as Date : new Date();
  const dateFilter = { gte: since, lte: until };
  const [diagnostics, activity, referrals, citationObservations, counts, indexNowStats, indexNowLatest, authorizedData] = await Promise.all([
    prisma.aiSearchDiagnostic.findMany({ orderBy: { checkedAt: "desc" }, take: 30 }),
    prisma.aiCrawlerActivity.findMany({ where: { bucketStart: dateFilter }, orderBy: { lastObservedAt: "desc" }, take: 2000 }),
    getAiReferralSummary(since, until),
    prisma.aiCitationObservation.findMany({ where: { observedAt: dateFilter }, orderBy: { observedAt: "desc" }, take: 100, include: { query: { select: { query: true } } } }),
    prisma.aiCrawlerActivity.aggregate({ where: { bucketStart: dateFilter, identityStatus: "VERIFIED_PUBLISHED_IP_RANGE" }, _sum: { requestCount: true } }),
    prisma.indexNowSubmission.groupBy({ by: ["statusCode"], _count: { _all: true }, where: { submittedAt: dateFilter } }),
    prisma.indexNowSubmission.findFirst({ orderBy: { submittedAt: "desc" }, select: { submittedAt: true } }),
    getAuthorizedSearchData(),
  ]);

  const latestDiagnostic = new Map<string, typeof diagnostics[number]>();
  for (const row of diagnostics) if (!latestDiagnostic.has(row.platform)) latestDiagnostic.set(row.platform, row);
  const siteDiagnostic = latestDiagnostic.get("site");
  latestDiagnostic.delete("site");

  return NextResponse.json({
    rangeDays,
    timeRange: { from: since.toISOString(), to: until.toISOString() },
    diagnostics: [...latestDiagnostic.values()].map((row) => ({ platform: row.platform, checkedAt: row.checkedAt.toISOString(), results: row.results })),
    siteDiagnostic: siteDiagnostic ? { checkedAt: siteDiagnostic.checkedAt.toISOString(), results: siteDiagnostic.results } : null,
    crawlerActivity: activity.map((row) => ({
      platform: row.platform,
      crawlerToken: row.crawlerToken,
      identityStatus: row.identityStatus,
      visits: row.requestCount,
      lastObservedAt: row.lastObservedAt.toISOString(),
      bucketStart: row.bucketStart.toISOString(),
      path: row.path,
      status: row.responseStatus,
      responseTimeMs: row.responseTimeMs,
    })),
    verifiedCrawlerVisits: counts._sum.requestCount ?? 0,
    indexNow: {
      configured: Boolean(getIndexNowKey()),
      enabled: isIndexNowEnabled(),
      submissionsByStatus: indexNowStats.map((item) => ({ statusCode: item.statusCode, count: item._count._all })),
      lastSubmittedAt: indexNowLatest?.submittedAt.toISOString() ?? null,
      note: "Accepted notifications are not confirmation of indexing.",
    },
    referrals,
    authorizedSearchData: authorizedData,
    citationObservations: citationObservations.map(({ query, ...row }) => ({ ...row, query: query.query, observedAt: row.observedAt.toISOString() })),
    crawlerDefinitions: AI_CRAWLERS,
    dataLimitations: {
      crawlerActivity: "Only appears after a trusted hosting/CDN access-log exporter sends batched records to the bearer-protected ingestion endpoint. User-Agent-only sightings are unverified; verified status requires matching the exporter-provided source IP against a current published provider range. Raw IP addresses are not persisted.",
      referrals: "First-party consent-based analytics sessions only; at most 5,000 recent sessions are sampled. Traffic not recorded by consented analytics is unavailable.",
      citations: "Only manually observed consumer-platform checks are stored. No consumer AI search product API is configured; no citations are fabricated.",
      googleAi: "AI Overview-specific impressions and citations are not exposed as separate Search Console metrics by this dashboard. Search Console OAuth is not used to invent AI Overview data.",
    },
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const now = Date.now();
  const recent = (refreshes.get(session.userId) ?? []).filter((time) => now - time < 60_000);
  if (recent.length >= RATE_LIMIT) return NextResponse.json({ error: "AI diagnostics are rate limited." }, { status: 429, headers: { "Retry-After": "60" } });
  recent.push(now);
  refreshes.set(session.userId, recent);

  try {
    const result = await runAiSearchDiagnostics();
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "AI search diagnostics failed." }, { status: 502 });
  }
}

async function getAiReferralSummary(since: Date, until: Date) {
  const rows = await prisma.analyticsSession.findMany({
    where: {
      startedAt: { gte: since, lte: until },
      visitor: { is: { OR: [
        { referrer: { contains: "chatgpt.com", mode: "insensitive" } },
        { referrer: { contains: "chat.openai.com", mode: "insensitive" } },
        { referrer: { contains: "gemini.google.com", mode: "insensitive" } },
        { referrer: { contains: "perplexity.ai", mode: "insensitive" } },
        { referrer: { contains: "copilot.microsoft.com", mode: "insensitive" } },
        { referrer: { contains: "claude.ai", mode: "insensitive" } },
      ] } },
    },
    orderBy: { startedAt: "desc" },
    take: 5000,
    select: {
      entryPage: true,
      visitor: { select: { visitorId: true, referrer: true } },
    },
  });
  const known: Array<{ platform: string; domains: string[] }> = [
    { platform: "ChatGPT", domains: ["chatgpt.com", "chat.openai.com"] },
    { platform: "Gemini", domains: ["gemini.google.com"] },
    { platform: "Perplexity", domains: ["perplexity.ai"] },
    { platform: "Microsoft Copilot", domains: ["copilot.microsoft.com"] },
    { platform: "Claude", domains: ["claude.ai"] },
  ];
  const summary = new Map<string, { sessions: number; visitors: Set<string>; landingPages: Map<string, number> }>();
  for (const row of rows) {
    const referrer = row.visitor.referrer;
    if (!referrer) continue;
    let host = "";
    try { host = new URL(referrer).hostname.toLowerCase(); } catch { continue; }
    const match = known.find(({ domains }) => domains.some((domain) => host === domain || host.endsWith(`.${domain}`)));
    if (!match) continue;
    const current = summary.get(match.platform) ?? { sessions: 0, visitors: new Set<string>(), landingPages: new Map<string, number>() };
    current.sessions += 1;
    current.visitors.add(row.visitor.visitorId);
    const landing = row.entryPage?.split("?")[0] || "/";
    current.landingPages.set(landing, (current.landingPages.get(landing) ?? 0) + 1);
    summary.set(match.platform, current);
  }
  return {
    periodDays: Math.max(1, Math.ceil((until.getTime() - since.getTime()) / (24 * 60 * 60_000))),
    sampledSessions: rows.length,
    sampleLimit: 5000,
    platforms: [...summary.entries()].map(([platform, data]) => ({
      platform,
      visitors: data.visitors.size,
      sessions: data.sessions,
      courseViews: null,
      enrollments: null,
      conversionRate: null,
      revenue: null,
      landingPages: [...data.landingPages.entries()].map(([path, count]) => ({ path, sessions: count })).sort((a, b) => b.sessions - a.sessions).slice(0, 10),
    })),
    note: "Only explicit recognized AI referrer hostnames are counted; direct and unrecognized traffic is not assigned to AI. Course-view, enrollment, conversion, and revenue attribution are unavailable in the existing consented analytics event schema.",
  };
}
