import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { parseInstagramUrl, parseYouTubeUrl } from "@/lib/social/parser";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [posts, settingsRow] = await Promise.all([
      prisma.socialMediaPost.findMany({
        orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
      }),
      prisma.socialMediaSettings.upsert({
        where: { id: "default" },
        update: {},
        create: { id: "default" },
      }),
    ]);

    const stats = {
      total: posts.length,
      youtube: posts.filter((p) => p.platform === "youtube").length,
      instagram: posts.filter((p) => p.platform === "instagram").length,
      published: posts.filter((p) => p.status === "PUBLISHED").length,
      draft: posts.filter((p) => p.status === "DRAFT").length,
      totalClicks: posts.reduce((sum, p) => sum + p.clickCount, 0),
    };

    return NextResponse.json({ posts, settings: settingsRow, stats });
  } catch (error) {
    console.error("GET /api/admin/social-media error:", error);
    return NextResponse.json(
      { error: "Failed to load social media data." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const {
      platform,
      title,
      description,
      postUrl,
      thumbnailUrl,
      thumbnailDriveFileId,
      thumbnailSource,
      isFeatured,
      showOnHomepage,
      status,
      displayOrder,
    } = body;

    if (!platform || !postUrl || !title) {
      return NextResponse.json(
        { error: "Platform, title, and post URL are required." },
        { status: 400 }
      );
    }

    const parsed =
      platform === "youtube"
        ? parseYouTubeUrl(postUrl)
        : platform === "instagram"
          ? parseInstagramUrl(postUrl)
          : null;

    if (!parsed) {
      return NextResponse.json(
        { error: `Invalid ${platform} URL.` },
        { status: 400 }
      );
    }

    const existing = await prisma.socialMediaPost.findUnique({
      where: { postUrl: String(postUrl).trim() },
    });
    if (existing) {
      return NextResponse.json(
        { error: "This social media post URL already exists." },
        { status: 409 }
      );
    }

    const resolvedThumb =
      thumbnailUrl ||
      parsed.thumbnailUrl ||
      (parsed.platform === "instagram"
        ? `/api/social-media/thumbnail?title=${encodeURIComponent(String(title).trim())}&type=${parsed.postType}`
        : null);

    const created = await prisma.socialMediaPost.create({
      data: {
        platform: parsed.platform,
        title: String(title).trim(),
        description: description ? String(description).trim() : null,
        postUrl: String(postUrl).trim(),
        externalPostId: parsed.externalPostId,
        postType: parsed.postType,
        embedUrl: parsed.embedUrl,
        thumbnailUrl: resolvedThumb,
        thumbnailDriveFileId: thumbnailDriveFileId || null,
        thumbnailSource:
          thumbnailSource ||
          (thumbnailUrl
            ? "manual"
            : parsed.platform === "instagram"
              ? "generated"
              : "automatic"),
        isFeatured: Boolean(isFeatured),
        showOnHomepage: showOnHomepage !== false,
        status: status === "DRAFT" ? "DRAFT" : "PUBLISHED",
        displayOrder: Number(displayOrder) || 0,
        createdBy: session.userId,
      },
    });

    revalidateTag("homepage-social-media", "max");
    revalidatePath("/");
    return NextResponse.json({ post: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/social-media error:", error);
    return NextResponse.json(
      { error: "Failed to create social media post." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();

    if (body.type === "settings") {
      const settings = await prisma.socialMediaSettings.upsert({
        where: { id: "default" },
        update: {
          youtubeChannelUrl: body.youtubeChannelUrl || null,
          instagramProfileUrl: body.instagramProfileUrl || null,
          sectionHeading: body.sectionHeading || "Stay Connected. Stay Inspired.",
          sectionDescription:
            body.sectionDescription ||
            "Explore our latest videos, helpful insights and inspiring moments. Connect with us beyond our website.",
          maxPosts: Number(body.maxPosts) || 8,
          defaultFilter: body.defaultFilter || "all",
          isSectionEnabled: Boolean(body.isSectionEnabled),
          isYoutubeEnabled: Boolean(body.isYoutubeEnabled),
          isInstagramEnabled: Boolean(body.isInstagramEnabled),
          isAutoplayEnabled: Boolean(body.isAutoplayEnabled),
        },
        create: {
          id: "default",
          youtubeChannelUrl: body.youtubeChannelUrl || null,
          instagramProfileUrl: body.instagramProfileUrl || null,
        },
      });
      revalidateTag("homepage-social-media", "max");
      revalidatePath("/");
      return NextResponse.json({ settings });
    }

    const { id, ...fields } = body;
    if (!id) {
      return NextResponse.json({ error: "Post ID required." }, { status: 400 });
    }

    const updated = await prisma.socialMediaPost.update({
      where: { id },
      data: {
        ...(fields.title !== undefined ? { title: String(fields.title).trim() } : {}),
        ...(fields.description !== undefined ? { description: fields.description } : {}),
        ...(fields.status !== undefined ? { status: fields.status } : {}),
        ...(fields.isFeatured !== undefined ? { isFeatured: Boolean(fields.isFeatured) } : {}),
        ...(fields.showOnHomepage !== undefined ? { showOnHomepage: Boolean(fields.showOnHomepage) } : {}),
        ...(fields.displayOrder !== undefined ? { displayOrder: Number(fields.displayOrder) } : {}),
        ...(fields.thumbnailUrl !== undefined ? { thumbnailUrl: fields.thumbnailUrl } : {}),
      },
    });

    revalidateTag("homepage-social-media", "max");
    revalidatePath("/");
    return NextResponse.json({ post: updated });
  } catch (error) {
    console.error("PATCH /api/admin/social-media error:", error);
    return NextResponse.json(
      { error: "Failed to update social media." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await req.json();
    if (!id) {
      return NextResponse.json({ error: "Post ID required." }, { status: 400 });
    }

    await prisma.socialMediaPost.delete({ where: { id } });
    revalidateTag("homepage-social-media", "max");
    revalidatePath("/");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/social-media error:", error);
    return NextResponse.json(
      { error: "Failed to delete social media post." },
      { status: 500 }
    );
  }
}
