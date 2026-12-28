import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getPublicAnalyticsConfig,
  isValidGoogleSiteVerification,
} from "./analyticsConfig";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("Google site verification and canonical site URL", () => {
  it("uses the www canonical host for either SamaChitta domain", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://samachitta.com");
    expect(getPublicAnalyticsConfig().siteUrl).toBe("https://www.samachitta.com");

    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.samachitta.com");
    expect(getPublicAnalyticsConfig().siteUrl).toBe("https://www.samachitta.com");
  });

  it("accepts only valid Google verification token values", () => {
    expect(isValidGoogleSiteVerification("verification_token_123456")).toBe(true);
    expect(isValidGoogleSiteVerification("too-short")).toBe(false);
    expect(isValidGoogleSiteVerification(undefined)).toBe(false);
  });
});
