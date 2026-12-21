export const ANALYTICS_CONSENT_KEY = "samachitta_analytics_consent";
export const ANALYTICS_CONSENT_EVENT = "samachitta:analytics-consent";

export type PublicAnalyticsConfig = {
  siteUrl: string;
  googleVerificationConfigured: boolean;
  bingVerificationConfigured: boolean;
  gtmId: string | null;
  gaMeasurementId: string | null;
};

const GTM_PATTERN = /^GTM-[A-Z0-9]+$/;
const GA_PATTERN = /^G-[A-Z0-9]{6,}$/;
const GOOGLE_VERIFICATION_PATTERN = /^[A-Za-z0-9_-]{20,100}$/;
const BING_VERIFICATION_PATTERN = /^[A-Fa-f0-9]{32}$/;
const GA4_PROPERTY_ID_PATTERN = /^\d{1,20}$/;

export function isValidGa4PropertyId(value: string): boolean {
  return GA4_PROPERTY_ID_PATTERN.test(value.trim());
}

export function isValidSearchConsoleProperty(value: string): boolean {
  const property = value.trim();
  if (/^sc-domain:[a-z0-9.-]+$/i.test(property)) return true;
  try {
    const url = new URL(property);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function getPublicAnalyticsConfig(): PublicAnalyticsConfig {
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://www.samachitta.com";
  let siteUrl = "https://www.samachitta.com";
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:" || parsed.hostname === "localhost") {
      siteUrl = parsed.origin;
    }
  } catch {
    // Keep the production default rather than emitting malformed URLs.
  }
  const gtmId = process.env.NEXT_PUBLIC_GTM_ID?.trim() || "";
  const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
  const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim() || "";
  const bingVerification = process.env.BING_SITE_VERIFICATION?.trim() || "";

  return {
    siteUrl,
    googleVerificationConfigured: GOOGLE_VERIFICATION_PATTERN.test(googleVerification),
    bingVerificationConfigured: BING_VERIFICATION_PATTERN.test(bingVerification),
    gtmId: GTM_PATTERN.test(gtmId) ? gtmId : null,
    gaMeasurementId: GA_PATTERN.test(gaMeasurementId) ? gaMeasurementId : null,
  };
}
