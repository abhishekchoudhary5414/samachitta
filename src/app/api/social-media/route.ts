import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get("platform");
    const limit = Math.min(50, Math.max(1, Number(searchParams.get("limit")) || 8));
    const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

    const settings = await prisma.socialMediaSettings.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    const publicCacheHeaders = platform
      ? { "Cache-Control": "public, max-age=0, s-maxage=300, stale-while-revalidate=300" }
      : { "Cache-Control": "public, max-age=0, s-maxage=1800, stale-while-revalidate=300" };

    if (platform === "youtube" || platform === "instagram") {
      const [posts, total] = await Promise.all([
        prisma.socialMediaPost.findMany({
          where: { status: "PUBLISHED", platform },
          orderBy: [
            { isFeatured: "desc" },
            { displayOrder: "asc" },
            { createdAt: "desc" },
          ],
          take: limit,
          skip: offset,
        }),
        prisma.socialMediaPost.count({
          where: { status: "PUBLISHED", platform },
        }),
      ]);
      return NextResponse.json({ settings, posts, total }, { headers: publicCacheHeaders });
    }

    if (!settings.isSectionEnabled) {
      return NextResponse.json(
        { settings, youtubePosts: [], instagramPosts: [] },
        { headers: publicCacheHeaders },
      );
    }

    const [youtubePosts, instagramPosts] = await Promise.all([
      settings.isYoutubeEnabled
        ? prisma.socialMediaPost.findMany({
            where: {
              status: "PUBLISHED",
              showOnHomepage: true,
              platform: "youtube",
            },
            orderBy: [
              { isFeatured: "desc" },
              { displayOrder: "asc" },
              { createdAt: "desc" },
            ],
            take: 4,
          })
        : Promise.resolve([]),
      settings.isInstagramEnabled
        ? prisma.socialMediaPost.findMany({
            where: {
              status: "PUBLISHED",
              showOnHomepage: true,
              platform: "instagram",
            },
            orderBy: [
              { isFeatured: "desc" },
              { displayOrder: "asc" },
              { createdAt: "desc" },
            ],
            take: 4,
          })
        : Promise.resolve([]),
    ]);

    return NextResponse.json(
      { settings, youtubePosts, instagramPosts },
      { headers: publicCacheHeaders },
    );
  } catch (error) {
    console.error("GET /api/social-media error:", error);
    return NextResponse.json(
      { error: "Failed to load social media." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const { postId, eventType, visitorId, pagePath } = await req.json();
    if (!postId || !eventType) {
      return NextResponse.json({ error: "Missing fields." }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.socialMediaAnalytics.create({
        data: {
          postId,
          eventType,
          visitorId: visitorId || null,
          pagePath: pagePath || "/",
        },
      }),
      ...(eventType !== "impression"
        ? [
            prisma.socialMediaPost.update({
              where: { id: postId },
              data: { clickCount: { increment: 1 } },
            }),
          ]
        : []),
    ]);

    return NextResponse.json({ recorded: true });
  } catch {
    return NextResponse.json({ recorded: false }, { status: 500 });
  }
}
