import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AI_SEARCH_QUERIES } from "@/data/seo/aiSearchQueries";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  await prisma.aiSearchQuery.createMany({
    data: AI_SEARCH_QUERIES.map((query) => ({ query })),
    skipDuplicates: true,
  });
  const queries = await prisma.aiSearchQuery.findMany({ where: { enabled: true }, orderBy: { createdAt: "asc" } });
  return NextResponse.json({ queries }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null) as { query?: unknown } | null;
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (query.length < 8 || query.length > 300) return NextResponse.json({ error: "Query must be between 8 and 300 characters." }, { status: 400 });
  try {
    const record = await prisma.aiSearchQuery.create({ data: { query } });
    return NextResponse.json({ query: record }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "P2002") return NextResponse.json({ error: "That query is already in the monitor." }, { status: 409 });
    return NextResponse.json({ error: "Could not add query." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Query ID is required." }, { status: 400 });
  await prisma.aiSearchQuery.update({ where: { id }, data: { enabled: false } });
  return NextResponse.json({ ok: true });
}
