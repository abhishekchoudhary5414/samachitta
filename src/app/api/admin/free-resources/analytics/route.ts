import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
  const url = new URL(request.url);
  const range = url.searchParams.get("range") || "30d";
  const allowed = new Set(["today", "7d", "30d", "90d", "all"]);
  if (!allowed.has(range)) return Response.json({ error: "Invalid date range." }, { status: 400 });
  const start = range === "all" ? undefined : new Date();
  if (start) {
    if (range === "today") start.setHours(0, 0, 0, 0);
    else start.setDate(start.getDate() - Number(range.slice(0, -1)));
  }
  const whereDate = start ? { gte: start } : undefined;
  const [total, published, drafts, pdfs, videos, totals, views, downloads, likes, popular, downloaded, liked, categories] = await Promise.all([
    prisma.freeResource.count(),
    prisma.freeResource.count({ where: { status: "PUBLISHED" } }),
    prisma.freeResource.count({ where: { status: "DRAFT" } }),
    prisma.freeResource.count({ where: { resourceType: "PDF" } }),
    prisma.freeResource.count({ where: { resourceType: "VIDEO" } }),
    prisma.freeResource.aggregate({ _sum: { viewCount: true, downloadCount: true, likeCount: true } }),
    prisma.resourceView.findMany({ where: whereDate ? { viewedAt: whereDate } : {}, select: { viewedAt: true } }),
    prisma.resourceDownload.findMany({ where: whereDate ? { downloadedAt: whereDate } : {}, select: { downloadedAt: true } }),
    prisma.resourceLike.findMany({ where: whereDate ? { createdAt: whereDate } : {}, select: { createdAt: true } }),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED" }, orderBy: { viewCount: "desc" }, take: 8, select: { id: true, title: true, slug: true, viewCount: true } }),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED" }, orderBy: { downloadCount: "desc" }, take: 8, select: { id: true, title: true, slug: true, downloadCount: true } }),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED" }, orderBy: { likeCount: "desc" }, take: 8, select: { id: true, title: true, slug: true, likeCount: true } }),
    prisma.resourceCategory.findMany({ where: { isActive: true }, select: { id: true, name: true, _count: { select: { resources: true } }, resources: { where: { status: "PUBLISHED" }, select: { viewCount: true, downloadCount: true, likeCount: true } } }, orderBy: { displayOrder: "asc" } }),
  ]);
  const byDay = new Map<string, { views: number; downloads: number; likes: number }>();
  const addEvent = (date: Date, field: "views" | "downloads" | "likes") => { const key = date.toISOString().slice(0, 10); const row = byDay.get(key) || { views: 0, downloads: 0, likes: 0 }; row[field] += 1; byDay.set(key, row); };
  views.forEach(({ viewedAt }) => addEvent(viewedAt, "views")); downloads.forEach(({ downloadedAt }) => addEvent(downloadedAt, "downloads")); likes.forEach(({ createdAt }) => addEvent(createdAt, "likes"));
  return Response.json({
    summary: { total, published, drafts, pdfs, videos, views: totals._sum.viewCount || 0, downloads: totals._sum.downloadCount || 0, likes: totals._sum.likeCount || 0 },
    engagement: [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, data]) => ({ date, ...data })),
    popular, downloaded, liked,
    categories: categories.map((item) => ({ id: item.id, name: item.name, resourceCount: item._count.resources, views: item.resources.reduce((sum, resource) => sum + resource.viewCount, 0), downloads: item.resources.reduce((sum, resource) => sum + resource.downloadCount, 0), likes: item.resources.reduce((sum, resource) => sum + resource.likeCount, 0) })),
  });
}
