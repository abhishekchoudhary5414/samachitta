import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const range = new URL(request.url).searchParams.get("range") || "30d";
  const allowed = new Set(["today", "7d", "30d", "90d", "all"]);
  if (!allowed.has(range)) return Response.json({ error: "Invalid date range." }, { status: 400 });

  const start = range === "all" ? undefined : new Date();
  if (start) {
    if (range === "today") start.setHours(0, 0, 0, 0);
    else start.setDate(start.getDate() - Number(range.slice(0, -1)));
  }
  const rangeFilter = start ? { gte: start } : undefined;
  const viewRange = rangeFilter ? { viewedAt: rangeFilter } : {};
  const downloadRange = rangeFilter ? { downloadedAt: rangeFilter } : {};
  const likeRange = rangeFilter ? { createdAt: rangeFilter } : {};

  const [
    total,
    published,
    drafts,
    pdfs,
    videos,
    views,
    downloads,
    likes,
    guestViews,
    studentViews,
    guestDownloads,
    studentDownloads,
    guestLikes,
    studentLikes,
    publishedResources,
    resourceTotals,
    categories,
  ] = await Promise.all([
    prisma.freeResource.count(),
    prisma.freeResource.count({ where: { status: "PUBLISHED" } }),
    prisma.freeResource.count({ where: { status: "DRAFT" } }),
    prisma.freeResource.count({ where: { resourceType: "PDF" } }),
    prisma.freeResource.count({ where: { resourceType: "VIDEO" } }),
    prisma.resourceView.findMany({ where: viewRange, select: { viewedAt: true } }),
    prisma.resourceDownload.findMany({ where: downloadRange, select: { downloadedAt: true } }),
    prisma.resourceLike.findMany({ where: likeRange, select: { createdAt: true } }),
    prisma.resourceView.count({ where: { anonymousVisitorId: { not: "" }, ...viewRange } }),
    prisma.resourceView.count({ where: { studentId: { not: "" }, ...viewRange } }),
    prisma.resourceDownload.count({ where: { anonymousVisitorId: { not: "" }, ...downloadRange } }),
    prisma.resourceDownload.count({ where: { studentId: { not: "" }, ...downloadRange } }),
    prisma.resourceLike.count({ where: { anonymousVisitorId: { not: "" }, ...likeRange } }),
    prisma.resourceLike.count({ where: { studentId: { not: "" }, ...likeRange } }),
    prisma.freeResource.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, slug: true, viewCount: true, downloadCount: true, likeCount: true },
    }),
    prisma.freeResource.findMany({ select: { viewCount: true, downloadCount: true, likeCount: true } }),
    prisma.resourceCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        name: true,
        resources: { where: { status: "PUBLISHED" }, select: { viewCount: true, downloadCount: true, likeCount: true } },
      },
    }),
  ]);

  const ranked = publishedResources;
  const allTimeTotals = resourceTotals.reduce((totals, resource) => ({
    views: totals.views + resource.viewCount,
    downloads: totals.downloads + resource.downloadCount,
    likes: totals.likes + resource.likeCount,
  }), { views: 0, downloads: 0, likes: 0 });

  const byDay = new Map<string, { views: number; downloads: number; likes: number }>();
  const addEvent = (date: Date, field: "views" | "downloads" | "likes") => {
    const key = date.toISOString().slice(0, 10);
    const row = byDay.get(key) || { views: 0, downloads: 0, likes: 0 };
    row[field] += 1;
    byDay.set(key, row);
  };
  views.forEach(({ viewedAt }) => addEvent(viewedAt, "views"));
  downloads.forEach(({ downloadedAt }) => addEvent(downloadedAt, "downloads"));
  likes.forEach(({ createdAt }) => addEvent(createdAt, "likes"));

  return Response.json({
    summary: {
      total,
      published,
      drafts,
      pdfs,
      videos,
      views: range === "all" ? allTimeTotals.views : views.length,
      downloads: range === "all" ? allTimeTotals.downloads : downloads.length,
      likes: range === "all" ? allTimeTotals.likes : likes.length,
    },
    identityBreakdown: {
      guests: { views: guestViews, downloads: guestDownloads, likes: guestLikes },
      students: { views: studentViews, downloads: studentDownloads, likes: studentLikes },
    },
    engagement: [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => ({ date, ...data })),
    popular: [...ranked].sort((a, b) => b.viewCount - a.viewCount).slice(0, 8),
    downloaded: [...ranked].sort((a, b) => b.downloadCount - a.downloadCount).slice(0, 8),
    liked: [...ranked].sort((a, b) => b.likeCount - a.likeCount).slice(0, 8),
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      resourceCount: category.resources.length,
      views: category.resources.reduce((sum, resource) => sum + resource.viewCount, 0),
      downloads: category.resources.reduce((sum, resource) => sum + resource.downloadCount, 0),
      likes: category.resources.reduce((sum, resource) => sum + resource.likeCount, 0),
    })),
  });
}
