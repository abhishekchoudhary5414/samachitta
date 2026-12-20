import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const revalidate = 300;

export async function GET() {
  const [categories, resourceCount] = await Promise.all([
    prisma.resourceCategory.findMany({ where: { isActive: true }, orderBy: [{ displayOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true, description: true, thumbnailUrl: true } }),
    prisma.freeResource.count({ where: { status: "PUBLISHED", category: { isActive: true } } }),
  ]);
  return NextResponse.json({ categories, totalResources: resourceCount }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
}
