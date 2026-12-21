import { NextResponse, type NextRequest } from "next/server";
import { findCityLandingLocation } from "@/lib/city-landing";
import { prisma } from "@/lib/prisma";

const activeCategoryCache = new Map<string, { active: boolean; expiresAt: number }>();
const CATEGORY_CACHE_MS = 60_000;

async function isActiveCityCategory(slug: string): Promise<boolean> {
  const cached = activeCategoryCache.get(slug);
  if (cached && cached.expiresAt > Date.now()) return cached.active;

  const category = await prisma.courseCategory.findFirst({
    where: { slug, isPublished: true },
    select: { id: true },
  });
  const active = Boolean(category);
  activeCategoryCache.set(slug, { active, expiresAt: Date.now() + CATEGORY_CACHE_MS });
  return active;
}

export async function proxy(request: NextRequest) {
  const indexNowKey = process.env.INDEXNOW_KEY?.trim() || "";
  const indexNowPath = request.nextUrl.pathname;
  if (indexNowPath.endsWith(".txt")) {
    const presentedKey = indexNowPath.slice(1, -4);
    if (/^[A-Za-z0-9-]{8,128}$/.test(presentedKey) && process.env.INDEXNOW_ENABLED !== "false" && indexNowKey && presentedKey === indexNowKey) {
      return new NextResponse(indexNowKey, {
        status: 200,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=300, s-maxage=300",
          "X-Robots-Tag": "noindex",
        },
      });
    }
  }

  const segments = request.nextUrl.pathname.split("/").filter(Boolean);
  if (segments.length !== 5 || segments[0] !== "courses") return NextResponse.next();

  const [, category, country, state, city] = segments;
  const isValidCity = Boolean(findCityLandingLocation(country, state, city));
  if (!isValidCity || !(await isActiveCityCategory(category))) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/courses/:category/:country/:state/:city", "/:key.txt"],
};
