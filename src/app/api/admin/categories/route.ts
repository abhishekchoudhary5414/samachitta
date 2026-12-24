import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";

export async function GET() {
  try {
    const categories = await prisma.courseCategory.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { courses: true } } },
    });
    return NextResponse.json({ categories });
  } catch (error) {
    console.error("GET /api/admin/categories error:", error);
    return NextResponse.json(
      { error: "Failed to load categories." },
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
      name,
      slug,
      shortDescription,
      description,
      imageUrl,
      imageAlt,
      displayOrder = 0,
      seoTitle,
      seoDescription,
      isPublished = true,
      isFeatured = false,
    } = body;

    if (!name) {
      return NextResponse.json(
        { error: "Category name is required." },
        { status: 400 }
      );
    }

    const cleanSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const created = await prisma.courseCategory.create({
      data: {
        name: String(name).trim(),
        slug: cleanSlug,
        shortDescription: shortDescription || null,
        description: description || null,
        imageUrl: imageUrl || null,
        imageAlt: imageAlt || null,
        displayOrder: Number(displayOrder) || 0,
        seoTitle: seoTitle || `${String(name).trim()} | SamaChitta`,
        seoDescription:
          seoDescription ||
          shortDescription ||
          description ||
          `Explore ${String(name).trim()} courses and guided practices on SamaChitta.`,
        isPublished: Boolean(isPublished),
        isFeatured: Boolean(isFeatured),
      },
    });

    revalidateTag("city-landing-categories", "max");
    revalidateTag("homepage-course-categories", "max");
    revalidateTag("public-courses", "max");
    await revalidatePublicSeo(created.isPublished ? [`/courses/${created.slug}`] : []);

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/categories error:", error);
    return NextResponse.json(
      { error: "Failed to create category." },
      { status: 500 }
    );
  }
}
