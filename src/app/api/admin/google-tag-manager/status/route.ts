import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { googleConfig, oauthConfigured, normalizeGoogleError } from "@/lib/google";
import { getTagManagerOverview } from "@/lib/google/tag-manager";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const config = googleConfig();
  if (!oauthConfigured()) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "Centralized Google OAuth credentials are missing.", portalUrl: "https://tagmanager.google.com/" });
  if (!config.gtmId) return NextResponse.json({ status: "Not Configured", configured: false, authenticated: false, checkedAt: null, message: "NEXT_PUBLIC_GTM_ID is missing.", portalUrl: "https://tagmanager.google.com/" });
  try {
    const result = await getTagManagerOverview();
    return NextResponse.json({
      status: result.matchedContainer ? "Connected" : "Container Not Found",
      configured: true,
      authenticated: true,
      checkedAt: new Date().toISOString(),
      message: result.matchedContainer
        ? "The GTM public container ID matches an authorized container."
        : `The OAuth account has no usable GTM containers (${result.containers.length} returned). Grant this account Read permission for container ${config.gtmId} in Google Tag Manager, then refresh.`,
      portalUrl: "https://tagmanager.google.com/",
    });
  } catch (error) {
    const normalized = normalizeGoogleError(error);
    return NextResponse.json({ status: normalized.code === "PERMISSION_DENIED" ? "Permission Denied" : normalized.code === "AUTHENTICATION_FAILED" ? "Authentication Failed" : "Error", configured: true, authenticated: false, checkedAt: new Date().toISOString(), message: normalized.message, portalUrl: "https://tagmanager.google.com/" });
  }
}
