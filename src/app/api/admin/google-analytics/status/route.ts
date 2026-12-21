import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { googleConfig, oauthConfigured, normalizeGoogleError } from "@/lib/google";
import { getGa4Overview } from "@/lib/google/analytics-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const config = googleConfig();
  if (!oauthConfigured()) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "Centralized Google OAuth credentials are missing.", portalUrl: "https://analytics.google.com/" });
  if (!/^\d+$/.test(config.ga4PropertyId)) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "GA4_PROPERTY_ID is missing or invalid.", portalUrl: "https://analytics.google.com/" });
  try {
    await getGa4Overview("7");
    return NextResponse.json({ status: "Connected", configured: true, authenticated: true, checkedAt: new Date().toISOString(), message: "GA4 property is authorized and the Data API returned a report.", portalUrl: "https://analytics.google.com/" });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ status: normalized.code === "CONFIGURATION_ERROR" ? "Configuration Error" : normalized.code === "PERMISSION_DENIED" ? "Permission Denied" : normalized.code === "QUOTA_EXCEEDED" ? "Quota Exceeded" : normalized.code === "AUTHENTICATION_FAILED" ? "Authentication Failed" : "Error", configured: true, authenticated: normalized.code === "CONFIGURATION_ERROR" || normalized.code === "PERMISSION_DENIED" ? true : false, checkedAt: new Date().toISOString(), message: normalized.code === "PERMISSION_DENIED" ? `The refresh-token account cannot access GA4 property ${config.ga4PropertyId}. Grant that account Viewer access in Google Analytics Admin, then refresh.` : normalized.message, portalUrl: "https://analytics.google.com/" });
  }
}
