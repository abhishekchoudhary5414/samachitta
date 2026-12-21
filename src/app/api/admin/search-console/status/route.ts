import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { googleConfig, oauthConfigured, normalizeGoogleError } from "@/lib/google";
import { searchConsoleStatus } from "@/lib/google/search-console";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const config = googleConfig();
  if (!oauthConfigured()) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "Centralized Google OAuth credentials are missing.", portalUrl: "https://search.google.com/search-console" });
  if (!config.searchConsoleProperty) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "GOOGLE_SEARCH_CONSOLE_PROPERTY is missing.", portalUrl: "https://search.google.com/search-console" });
  try {
    const result = await searchConsoleStatus();
    const authorizedCount = result.accessibleProperties.length;
    return NextResponse.json({
      status: result.propertyAccessible ? "Connected" : "Property Not Found",
      configured: true,
      authenticated: result.authenticated,
      checkedAt: new Date().toISOString(),
      message: result.propertyAccessible
        ? "Configured Search Console property is accessible."
        : `The OAuth account has no usable Search Console properties (${authorizedCount} returned). Grant this Google account access to ${config.searchConsoleProperty} in Search Console, then refresh.`,
      portalUrl: "https://search.google.com/search-console",
      accessibleProperties: result.accessibleProperties,
    });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ status: normalized.code === "PERMISSION_DENIED" ? "Permission Denied" : normalized.code === "QUOTA_EXCEEDED" ? "Quota Exceeded" : normalized.code === "AUTHENTICATION_FAILED" ? "Authentication Failed" : "Error", configured: true, authenticated: false, checkedAt: new Date().toISOString(), message: normalized.message, portalUrl: "https://search.google.com/search-console" });
  }
}
