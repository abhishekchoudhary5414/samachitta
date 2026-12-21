import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { listSearchConsoleSitemaps } from "@/lib/google/search-console";
import { normalizeGoogleError } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    return NextResponse.json({ sitemaps: await listSearchConsoleSitemaps(), checkedAt: new Date().toISOString() }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ error: normalized.message, code: normalized.code }, { status: normalized.status >= 400 ? normalized.status : 502 });
  }
}
