import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSearchConsoleReport } from "@/lib/google/search-console";
import { normalizeGoogleError } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  try {
    const range = new URL(request.url).searchParams.get("range") || "30";
    return NextResponse.json(await getSearchConsoleReport(range), { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ error: normalized.message, code: normalized.code }, { status: normalized.status >= 400 ? normalized.status : 502 });
  }
}
