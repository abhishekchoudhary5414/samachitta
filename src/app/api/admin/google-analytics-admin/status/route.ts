import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { googleConfig, oauthConfigured, normalizeGoogleError } from "@/lib/google";
import { getAnalyticsAdminOverview } from "@/lib/google/analytics-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const config = googleConfig();
  if (!oauthConfigured()) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "Centralized Google OAuth credentials are missing.", portalUrl: "https://analytics.google.com/" });
  if (!/^\d+$/.test(config.ga4PropertyId)) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "GA4_PROPERTY_ID is missing or invalid.", portalUrl: "https://analytics.google.com/" });
  try {
    await getAnalyticsAdminOverview();
    return NextResponse.json({ status: "Connected", configured: true, authenticated: true, checkedAt: new Date().toISOString(), message: "Authorized Analytics Admin API request succeeded.", portalUrl: "https://analytics.google.com/" });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ status: normalized.code === "PERMISSION_DENIED" ? "Permission Denied" : normalized.code === "AUTHENTICATION_FAILED" ? "Authentication Failed" : "Error", configured: true, authenticated: false, checkedAt: new Date().toISOString(), message: normalized.message, portalUrl: "https://analytics.google.com/" });
  }
}
