import { NextResponse } from "next/server";
import { getPublicAnalyticsConfig } from "@/lib/analytics/analyticsConfig";
import { getSession } from "@/lib/auth";
import { SITE_URL } from "@/lib/seo/config";

type PublicPageCheck = {
  path: string;
  origin: string;
  requestedUrl: string;
  finalUrl: string | null;
  status: number | null;
  reachable: boolean;
  canonical: boolean;
  redirected: boolean;
  error?: string;
};

async function checkPublicPage(origin: string, path: string, canonicalOrigin: string): Promise<PublicPageCheck> {
  const requestedUrl = new URL(path, origin).toString();
  try {
    const response = await fetch(requestedUrl, {
      method: "HEAD",
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const finalUrl = response.url;
    const final = new URL(finalUrl);
    const finalPath = final.pathname.replace(/\/$/, "") || "/";
    const expectedPath = path.replace(/\/$/, "") || "/";

    return {
      path,
      origin,
      requestedUrl,
      finalUrl,
      status: response.status,
      reachable: response.ok,
      canonical: final.origin === canonicalOrigin && finalPath === expectedPath,
      redirected: response.redirected,
    };
  } catch {
    return {
      path,
      origin,
      requestedUrl,
      finalUrl: null,
      status: null,
      reachable: false,
      canonical: false,
      redirected: false,
      error: "The public page could not be reached from the application server.",
    };
  }
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const config = getPublicAnalyticsConfig();
  const canonicalOrigin = new URL(SITE_URL).origin;
  const origins =
    canonicalOrigin === "https://www.samachitta.com"
      ? ["https://www.samachitta.com", "https://samachitta.com"]
      : [canonicalOrigin];
  const checks = await Promise.all(
    origins.flatMap((origin) =>
      ["/", "/privacy-policy"].map((path) =>
        checkPublicPage(origin, path, canonicalOrigin),
      ),
    ),
  );

  return NextResponse.json({
    canonicalUrl: `${canonicalOrigin}/`,
    googleSiteVerificationConfigured: config.googleVerificationConfigured,
    checks,
  });
}
