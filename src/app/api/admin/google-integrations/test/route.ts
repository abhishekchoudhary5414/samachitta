import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getSearchConsoleReport } from "@/lib/google/search-console";
import { getGa4Overview, getGa4Realtime } from "@/lib/google/analytics-data";
import { getAnalyticsAdminOverview } from "@/lib/google/analytics-admin";
import { getTagManagerOverview } from "@/lib/google/tag-manager";
import { normalizeGoogleError } from "@/lib/google";

export const dynamic = "force-dynamic";

async function test(name: string, run: () => Promise<unknown>) {
  try {
    await run();
    return { name, status: "Connected", message: "Authorized read-only API request succeeded." };
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return { name, status: normalized.code === "PERMISSION_DENIED" ? "Permission Denied" : normalized.code === "QUOTA_EXCEEDED" ? "Quota Exceeded" : normalized.code === "AUTHENTICATION_FAILED" ? "Authentication Failed" : "Error", message: normalized.message };
  }
}

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const results = await Promise.all([
    test("Google Search Console", () => getSearchConsoleReport("7")),
    test("Google Analytics Data", async () => { await getGa4Overview("7"); await getGa4Realtime(); }),
    test("Google Analytics Admin", () => getAnalyticsAdminOverview()),
    test("Google Tag Manager", () => getTagManagerOverview()),
  ]);
  return NextResponse.json({ checkedAt: new Date().toISOString(), results }, { headers: { "Cache-Control": "no-store" } });
}
