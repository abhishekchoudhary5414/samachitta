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
    resourceViews,
    resourceDownloads,
    resourceLikes,
    publishedResources,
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
    prisma.resourceView.groupBy({ by: ["resourceId"], _count: { _all: true } }),
    prisma.resourceDownload.groupBy({ by: ["resourceId"], _count: { _all: true } }),
    prisma.resourceLike.groupBy({ by: ["resourceId"], _count: { _all: true } }),
    prisma.freeResource.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, title: true, slug: true },
    }),
    prisma.resourceCategory.findMany({
      where: { isActive: true },
      orderBy: { displayOrder: "asc" },
      select: {
        id: true,
        name: true,
        resources: { where: { status: "PUBLISHED" }, select: { id: true } },
      },
    }),
  ]);

  const viewCounts = new Map(resourceViews.map(({ resourceId, _count }) => [resourceId, _count._all]));
  const downloadCounts = new Map(resourceDownloads.map(({ resourceId, _count }) => [resourceId, _count._all]));
  const likeCounts = new Map(resourceLikes.map(({ resourceId, _count }) => [resourceId, _count._all]));
  const ranked = publishedResources.map((resource) => ({
    ...resource,
    viewCount: viewCounts.get(resource.id) ?? 0,
    downloadCount: downloadCounts.get(resource.id) ?? 0,
    likeCount: likeCounts.get(resource.id) ?? 0,
  }));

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
      views: views.length,
      downloads: downloads.length,
      likes: likes.length,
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
      views: category.resources.reduce((sum, resource) => sum + (viewCounts.get(resource.id) ?? 0), 0),
      downloads: category.resources.reduce((sum, resource) => sum + (downloadCounts.get(resource.id) ?? 0), 0),
      likes: category.resources.reduce((sum, resource) => sum + (likeCounts.get(resource.id) ?? 0), 0),
    })),
  });
}
