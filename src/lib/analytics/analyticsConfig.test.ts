import { afterEach, describe, expect, it, vi } from "vitest";
import { getPublicAnalyticsConfig, isValidGa4PropertyId, isValidSearchConsoleProperty } from "./analyticsConfig";

afterEach(() => vi.unstubAllEnvs());

describe("getPublicAnalyticsConfig", () => {
  it("uses the safe production origin when the site URL is malformed", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "javascript:alert(1)");
    expect(getPublicAnalyticsConfig().siteUrl).toBe("https://www.samachitta.com");
  });

  it("validates public provider identifiers independently", () => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", "GTM-KSS4F53R");
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "");
    vi.stubEnv("GOOGLE_SITE_VERIFICATION", "short");
    vi.stubEnv("BING_SITE_VERIFICATION", "DF75FAFB534C3E67B4FC9393764EEF29");

    const config = getPublicAnalyticsConfig();
    expect(config.gtmId).toBe("GTM-KSS4F53R");
    expect(config.gaMeasurementId).toBeNull();
    expect(config.googleVerificationConfigured).toBe(false);
    expect(config.bingVerificationConfigured).toBe(true);
  });

  it("accepts a valid GA4 measurement ID without treating it as a GTM ID", () => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", "");
    vi.stubEnv("NEXT_PUBLIC_GA_MEASUREMENT_ID", "G-ABC1234567");

    const config = getPublicAnalyticsConfig();
    expect(config.gaMeasurementId).toBe("G-ABC1234567");
    expect(config.gtmId).toBeNull();
  });

  it("validates server-side analytics property identifiers", () => {
    expect(isValidGa4PropertyId("123456789")).toBe(true);
    expect(isValidGa4PropertyId("G-ABC1234567")).toBe(false);
    expect(isValidSearchConsoleProperty("sc-domain:samachitta.com")).toBe(true);
    expect(isValidSearchConsoleProperty("javascript:alert(1)")).toBe(false);
  });
});
