import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { AI_CRAWLERS } from "@/data/seo/aiCrawlers";
import { prisma } from "@/lib/prisma";
import { isApprovedCrawlLogPath } from "@/lib/seo/aiSearchDiagnostics";
import { preloadAiCrawlerIpRanges, verifyAiCrawlerIp } from "@/lib/seo/verifyAiCrawlerIp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: Request): boolean {
  const expected = process.env.AI_CRAWLER_LOG_INGEST_SECRET?.trim();
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

type LogEvent = { crawlerToken?: unknown; path?: unknown; status?: unknown; responseTimeMs?: unknown; observedAt?: unknown; sourceIp?: unknown };

export async function POST(request: Request) {
  if (!isAuthorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await request.json().catch(() => null) as { events?: unknown } | null;
  if (!body || !Array.isArray(body.events) || body.events.length === 0 || body.events.length > 100) {
    return NextResponse.json({ error: "Provide a batch of 1 to 100 access-log events." }, { status: 400 });
  }

  const accepted: Array<{ crawlerToken: string; platform: string; path: string; userAgentToken: string; responseStatus: number | null; responseTimeMs: number | null; bucketStart: Date; lastObservedAt: Date; identityStatus: string; source: string }> = [];
  const rejected = { unknownCrawler: 0, privateOrInvalidPath: 0, invalidFields: 0 };
  const now = Date.now();
  const tokensToVerify = [...new Set((body.events as LogEvent[])
    .map((event) => typeof event.crawlerToken === "string" ? event.crawlerToken : "")
    .filter((token) => AI_CRAWLERS.some((crawler) => crawler.token === token && crawler.ipVerification === "published-ip-ranges")))];
  await Promise.all(tokensToVerify.map(preloadAiCrawlerIpRanges));

  for (const raw of body.events as LogEvent[]) {
    const token = typeof raw.crawlerToken === "string" ? raw.crawlerToken : "";
    const crawler = AI_CRAWLERS.find((item) => item.token === token && item.purpose !== "product-control");
    if (!crawler) { rejected.unknownCrawler += 1; continue; }
    if (typeof raw.path !== "string" || !isApprovedCrawlLogPath(raw.path)) { rejected.privateOrInvalidPath += 1; continue; }
    const status = Number(raw.status);
    const duration = Number(raw.responseTimeMs);
    const observed = raw.observedAt ? new Date(String(raw.observedAt)) : new Date(now);
    if (!Number.isInteger(status) || status < 100 || status > 599 || !Number.isFinite(observed.getTime()) || observed.getTime() > now + 5 * 60_000 || observed.getTime() < now - 7 * 24 * 60 * 60_000) {
      rejected.invalidFields += 1; continue;
    }
    const bucketStart = new Date(observed);
    bucketStart.setUTCMinutes(0, 0, 0);
    const sourceIp = typeof raw.sourceIp === "string" ? raw.sourceIp.trim() : null;
    const ipVerified = await verifyAiCrawlerIp(crawler.token, sourceIp);
    accepted.push({
      crawlerToken: crawler.token,
      platform: crawler.platform,
      path: raw.path.split("?")[0].slice(0, 500),
      userAgentToken: crawler.token,
      responseStatus: status,
      responseTimeMs: Number.isInteger(duration) && duration >= 0 && duration <= 600_000 ? duration : null,
      bucketStart,
      lastObservedAt: observed,
      identityStatus: ipVerified === true ? "VERIFIED_PUBLISHED_IP_RANGE" : ipVerified === false ? "UNVERIFIED_IP_MISMATCH" : "UNVERIFIED_NO_IP_EVIDENCE",
      source: "SIGNED_ACCESS_LOG_INGEST",
    });
  }

  if (accepted.length) {
    await prisma.$transaction(accepted.map((event) => prisma.aiCrawlerActivity.upsert({
      where: { crawlerToken_path_bucketStart_identityStatus: { crawlerToken: event.crawlerToken, path: event.path, bucketStart: event.bucketStart, identityStatus: event.identityStatus } },
      create: { ...event, requestCount: 1 },
      update: {
        requestCount: { increment: 1 },
        lastObservedAt: event.lastObservedAt,
        responseStatus: event.responseStatus,
        responseTimeMs: event.responseTimeMs,
      },
    })));
  }

  return NextResponse.json({ accepted: accepted.length, rejected }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
