import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const url = new URL(req.url);
    const range = url.searchParams.get("range") || "all";
    const days =
      range === "today" ? 1 : range === "7d" ? 7 : range === "90d" ? 90 : 30;
    const since =
      range === "all"
        ? new Date(0)
        : new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    const fiveMinsAgo = new Date(Date.now() - 5 * 60 * 1000);

    const [
      visitors,
      sessionsCount,
      activeVisitors,
      events,
      enrollmentsCount,
      orders,
    ] = await Promise.all([
      prisma.analyticsVisitor.findMany({
        where: { lastVisitAt: { gte: since } },
        orderBy: { lastVisitAt: "desc" },
        take: 100,
      }),
      prisma.analyticsSession.count({ where: { startedAt: { gte: since } } }),
      prisma.analyticsSession.count({
        where: { lastActive: { gte: fiveMinsAgo } },
      }),
      prisma.analyticsEvent.findMany({
        where: { createdAt: { gte: since } },
        orderBy: { createdAt: "asc" },
        take: 2000,
      }),
      prisma.enrollment.count({ where: { enrolledAt: { gte: since } } }),
      prisma.order.findMany({
        where: { status: "PAID", createdAt: { gte: since } },
        select: { amountUsd: true },
      }),
    ]);

    const pageViews = events.filter((e) => e.eventType === "PAGE_VIEW");
    const clicks = events.filter((e) => e.eventType === "CLICK");
    const totalRevenueCents = orders.reduce((s, o) => s + o.amountUsd, 0);
    const returningVisitors = visitors.filter((v) => v.totalSessions > 1).length;
    const conversionRate =
      visitors.length > 0
        ? Number(((enrollmentsCount / visitors.length) * 100).toFixed(1))
        : 0;

    // Traffic by day
    const byDayMap = new Map<string, { date: string; views: number; clicks: number }>();
    for (const ev of events) {
      const day = ev.createdAt.toISOString().slice(0, 10);
      const entry = byDayMap.get(day) || { date: day, views: 0, clicks: 0 };
      if (ev.eventType === "PAGE_VIEW") entry.views++;
      if (ev.eventType === "CLICK") entry.clicks++;
      byDayMap.set(day, entry);
    }

    // Device distribution
    const deviceMap = new Map<string, number>();
    for (const v of visitors) {
      const d = v.deviceCategory || "Desktop";
      deviceMap.set(d, (deviceMap.get(d) || 0) + 1);
    }

    // Top pages
    const pageMap = new Map<string, number>();
    for (const pv of pageViews) {
      pageMap.set(pv.pagePath, (pageMap.get(pv.pagePath) || 0) + 1);
    }

    return NextResponse.json({
      kpis: {
        totalVisitors: visitors.length,
        uniqueVisitors: visitors.length,
        activeVisitors,
        totalSessions: sessionsCount,
        totalPageViews: pageViews.length,
        totalClicks: clicks.length,
        returningVisitors,
        totalEnrollments: enrollmentsCount,
        conversionRate,
        totalOrders: orders.length,
        totalRevenueUsd: Number((totalRevenueCents / 100).toFixed(2)),
      },
      trafficOverTime: Array.from(byDayMap.values()),
      deviceDistribution: Array.from(deviceMap.entries()).map(
        ([name, value]) => ({ name, value })
      ),
      topPages: Array.from(pageMap.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map(([page, views]) => ({ page, views })),
      recentVisitors: visitors.slice(0, 20),
    });
  } catch (error) {
    console.error("GET /api/admin/analytics/overview error:", error);
    return NextResponse.json(
      { error: "Failed to load analytics." },
      { status: 500 }
    );
  }
}
