import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/config";
import {
  cityLandingPath,
  getCityLandingCopy,
  getCityLandingMetaDescription,
  getCityLandingLocations,
} from "@/lib/city-landing";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

export async function GET(request: NextRequest) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const searchParams = request.nextUrl.searchParams;
  const category = searchParams.get("category") || "";
  const countryFilter = searchParams.get("country")?.trim().toLowerCase() || "";
  const stateFilter = searchParams.get("state")?.trim().toLowerCase() || "";
  const cityFilter = searchParams.get("city")?.trim().toLowerCase() || "";
  const page = Number(searchParams.get("page") || "1");
  if (!category || !Number.isSafeInteger(page) || page < 1) {
    return NextResponse.json({ error: "Invalid city sitemap page." }, { status: 400 });
  }

  const activeCategory = await prisma.courseCategory.findFirst({
    where: { slug: category, isPublished: true },
    select: { slug: true, name: true },
  });
  if (!activeCategory) return NextResponse.json({ error: "Category is not published." }, { status: 404 });

  const allLocations = getCityLandingLocations();
  const countries = [...new Set(allLocations.map((location) => location.country))].sort();
  const states = [...new Set(allLocations.filter((location) => !countryFilter || location.country.toLowerCase() === countryFilter).map((location) => location.state))].sort();
  const filteredLocations = allLocations.filter((location) =>
    (!countryFilter || location.country.toLowerCase() === countryFilter) &&
    (!stateFilter || location.state.toLowerCase() === stateFilter) &&
    (!cityFilter || location.city.toLowerCase().includes(cityFilter)),
  );
  const total = filteredLocations.length;
  const pages = Math.ceil(total / PAGE_SIZE);
  if (page > pages) return NextResponse.json({ error: "City URL page not found." }, { status: 404 });

  const locations = filteredLocations.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const publishedCourseEvidenceCount = await prisma.course.count({
    where: { category: { slug: activeCategory.slug }, isPublished: true, isArchived: false, noIndex: false },
  });
  return NextResponse.json({
    category: activeCategory,
    page,
    pageSize: PAGE_SIZE,
    pages,
    total,
    filters: { countries, states },
    publishedCourseEvidenceCount,
    urls: locations.map((location) => ({
      city: location.city,
      state: location.state,
      country: location.country,
      h1: getCityLandingCopy(activeCategory.slug, location, activeCategory.name).title,
      metaTitle: `Online ${activeCategory.name} Courses in ${location.city} | SamaChitta`,
      metaDescription: getCityLandingMetaDescription(activeCategory.slug, location, activeCategory.name),
      canonicalUrl: new URL(cityLandingPath(activeCategory.slug, location), SITE_URL).toString(),
      indexingDirective: "index, follow",
      sitemapIncluded: true,
      potentialLowValueRisk: publishedCourseEvidenceCount === 0,
      url: new URL(cityLandingPath(activeCategory.slug, location), SITE_URL).toString(),
    })),
  });
}
