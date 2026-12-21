import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { BlogStatus } from "@prisma/client";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [blogs, categories] = await Promise.all([
      prisma.blog.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          author: { select: { id: true, name: true } },
        },
      }),
      prisma.blogCategory.findMany({ orderBy: { name: "asc" } }),
    ]);

    return NextResponse.json({ blogs, categories });
  } catch (error) {
    console.error("GET /api/admin/blogs error:", error);
    return NextResponse.json(
      { error: "Failed to load blogs." },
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
      title,
      slug,
      excerpt,
      content,
      featuredImage,
      categoryId,
      tags = [],
      status = "DRAFT",
      metaTitle,
      metaDescription,
      canonicalUrl,
      scheduledAt,
    } = body;

    if (!title || !slug || !excerpt || !content) {
      return NextResponse.json(
        { error: "Title, slug, excerpt, and content are required." },
        { status: 400 }
      );
    }

    const cleanSlug = String(slug)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "");

    const existing = await prisma.blog.findUnique({
      where: { slug: cleanSlug },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A blog with this slug already exists." },
        { status: 409 }
      );
    }

    const blogStatus = status as BlogStatus;
    const publishedAt = blogStatus === "PUBLISHED" ? new Date() : null;
    const parsedScheduledAt =
      blogStatus === "SCHEDULED" && scheduledAt ? new Date(scheduledAt) : null;

    const blog = await prisma.blog.create({
      data: {
        title: String(title).trim(),
        slug: cleanSlug,
        excerpt: String(excerpt).trim(),
        content: String(content),
        featuredImage: featuredImage || null,
        categoryId: categoryId || null,
        tags: Array.isArray(tags) ? tags : [],
        authorId: session.userId,
        status: blogStatus,
        metaTitle: metaTitle ? String(metaTitle).trim() : null,
        metaDescription: metaDescription ? String(metaDescription).trim() : null,
        canonicalUrl: canonicalUrl ? String(canonicalUrl).trim() : null,
        publishedAt,
        scheduledAt: parsedScheduledAt,
      },
    });

    await revalidatePublicSeo(blog.status === "PUBLISHED" ? [`/blog/${blog.slug}`] : []);
    return NextResponse.json({ blog }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/blogs error:", error);
    return NextResponse.json(
      { error: "Failed to create blog." },
      { status: 500 }
    );
  }
}
