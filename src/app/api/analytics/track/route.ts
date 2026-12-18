import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      visitorId,
      sessionId,
      eventType = "PAGE_VIEW",
      eventName,
      elementId,
      elementLabel,
      pagePath = "/",
      pageTitle,
      destinationPath,
      courseId,
      durationSeconds = 0,
      scrollDepth = 0,
      deviceCategory = "Desktop",
      browser = "Unknown",
      os = "Unknown",
      referrer,
      utmSource,
      utmMedium,
      utmCampaign,
    } = body;

    if (!visitorId || !sessionId || String(pagePath).startsWith("/admin")) {
      return NextResponse.json({ ignored: true });
    }

    const userSession = await getSession();

    await prisma.analyticsVisitor.upsert({
      where: { visitorId },
      update: {
        lastVisitAt: new Date(),
        ...(userSession?.userId ? { userId: userSession.userId } : {}),
        ...(eventType === "PAGE_VIEW"
          ? { totalPageViews: { increment: 1 } }
          : {}),
        ...(eventType === "CLICK" ? { totalClicks: { increment: 1 } } : {}),
      },
      create: {
        visitorId,
        userId: userSession?.userId || null,
        totalSessions: 1,
        totalPageViews: eventType === "PAGE_VIEW" ? 1 : 0,
        totalClicks: eventType === "CLICK" ? 1 : 0,
        deviceCategory,
        browser,
        os,
        referrer: referrer || null,
        utmSource: utmSource || null,
        utmMedium: utmMedium || null,
        utmCampaign: utmCampaign || null,
      },
    });

    await prisma.analyticsSession.upsert({
      where: { sessionId },
      update: {
        lastActive: new Date(),
        exitPage: pagePath,
      },
      create: {
        sessionId,
        visitorId,
        entryPage: pagePath,
        exitPage: pagePath,
      },
    });

    await prisma.analyticsEvent.create({
      data: {
        visitorId,
        sessionId,
        eventType,
        eventName: eventName || null,
        elementId: elementId || null,
        elementLabel: elementLabel || null,
        pagePath,
        pageTitle: pageTitle || null,
        destinationPath: destinationPath || null,
        courseId: courseId || null,
        durationSeconds: Number(durationSeconds) || 0,
        scrollDepth: Number(scrollDepth) || 0,
        deviceCategory,
      },
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("POST /api/analytics/track error:", error);
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
