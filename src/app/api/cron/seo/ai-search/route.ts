import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishPdfResourceDocument } from "@/lib/pdf-resource-publication";
import { runAiSearchDiagnostics } from "@/lib/seo/aiSearchDiagnostics";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request) {
  const expected = process.env.SEO_CRON_SECRET?.trim() || "";
  const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim() || "";
  if (!expected || !supplied) return false;
  const left = Buffer.from(expected);
  const right = Buffer.from(supplied);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const now = new Date();
  await prisma.aiSearchJobLock.createMany({ data: [{ id: "daily-ai-search", lockedUntil: new Date(0) }], skipDuplicates: true });
  const claimed = await prisma.aiSearchJobLock.updateMany({
    where: { id: "daily-ai-search", lockedUntil: { lte: now } },
    data: { lockedUntil: new Date(now.getTime() + 10 * 60_000) },
  });
  if (!claimed.count) return NextResponse.json({ error: "A scheduled AI search diagnostic is already running." }, { status: 409 });

  try {
    const nowAt = new Date();
    const dueBlogs = await prisma.blog.findMany({
      where: { status: "SCHEDULED", scheduledAt: { lte: nowAt } },
      select: { id: true, slug: true },
      take: 100,
      orderBy: { scheduledAt: "asc" },
    });
    if (dueBlogs.length) {
      await prisma.blog.updateMany({
        where: { id: { in: dueBlogs.map((blog) => blog.id) }, status: "SCHEDULED", scheduledAt: { lte: nowAt } },
        data: { status: "PUBLISHED", publishedAt: nowAt },
      });
      await revalidatePublicSeo(dueBlogs.map((blog) => `/blog/${blog.slug}`));
    }
    const duePdfDocuments = await prisma.pdfResourceDocument.findMany({
      where: { status: "SCHEDULED", scheduledAt: { lte: nowAt } },
      select: { id: true },
      take: 100,
      orderBy: { scheduledAt: "asc" },
    });
    let scheduledPdfsPublished = 0;
    const failedPdfIds: string[] = [];
    for (const document of duePdfDocuments) {
      try {
        await publishPdfResourceDocument(document.id);
        scheduledPdfsPublished += 1;
      } catch (error) {
        failedPdfIds.push(document.id);
        console.error("Scheduled PDF publication failed.", {
          documentId: document.id,
          error,
        });
      }
    }
    const result = await runAiSearchDiagnostics();
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60_000);
    await Promise.all([
      prisma.aiCrawlerActivity.deleteMany({ where: { bucketStart: { lt: cutoff } } }),
      prisma.aiSearchDiagnostic.deleteMany({ where: { checkedAt: { lt: cutoff } } }),
      prisma.indexNowSubmission.deleteMany({ where: { submittedAt: { lt: new Date(Date.now() - 365 * 24 * 60 * 60_000) } } }),
      prisma.aiCitationObservation.deleteMany({ where: { observedAt: { lt: new Date(Date.now() - 365 * 24 * 60 * 60_000) } } }),
    ]);
    return NextResponse.json({ ok: true, checkedAt: result.checkedAt, scheduledBlogsPublished: dueBlogs.length, scheduledPdfsPublished, failedPdfIds, retentionDays: 90 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Scheduled AI search diagnostic failed." }, { status: 502 });
  } finally {
    await prisma.aiSearchJobLock.update({ where: { id: "daily-ai-search" }, data: { lockedUntil: new Date(0) } }).catch(() => undefined);
  }
}
