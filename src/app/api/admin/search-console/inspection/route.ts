import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { inspectSearchConsoleUrl } from "@/lib/google/search-console";
import { normalizeGoogleError } from "@/lib/google";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await request.json().catch(() => null) as { url?: unknown } | null;
  const url = typeof body?.url === "string" ? body.url.trim() : "";
  if (!/^https:\/\/www\.samachitta\.com\//.test(url)) return NextResponse.json({ error: "Enter a public https://www.samachitta.com URL." }, { status: 400 });
  try {
    return NextResponse.json({ url, inspectedAt: new Date().toISOString(), result: await inspectSearchConsoleUrl(url) }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ error: normalized.message, code: normalized.code }, { status: normalized.status >= 400 ? normalized.status : 502 });
  }
}
