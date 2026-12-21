import { describe, expect, it } from "vitest";
import { googleConfig, oauthConfigured } from "./config";
import { normalizeGoogleError } from "./errors";
import { GA4_METRIC_REGISTRY, ga4Metric } from "./analytics/metrics";
import { validateGa4ReportFields, safeDivide, formatPercentage } from "./analytics/validation";
import { calculateAverageEngagementTime, calculateAverageEngagementTimePerSession } from "./analytics/derived-metrics";

describe("Google reporting configuration", () => {
  it("reports missing OAuth configuration without exposing secrets", () => {
    const previous = { ...process.env };
    delete process.env.GOOGLE_CLIENT_ID;
    delete process.env.GOOGLE_CLIENT_SECRET;
    delete process.env.GOOGLE_REFRESH_TOKEN;
    expect(oauthConfigured()).toBe(false);
    expect(googleConfig().clientSecret).toBe("");
    process.env = previous;
  });

  it("normalizes invalid_grant authentication failures", () => {
    const result = normalizeGoogleError(new Error("invalid_grant: Token has been expired or revoked"));
    expect(result.code).toBe("AUTHENTICATION_FAILED");
  });

  it("normalizes quota failures", () => {
    const result = normalizeGoogleError(Object.assign(new Error("Quota exceeded"), { code: 429 }));
    expect(result.code).toBe("QUOTA_EXCEEDED");
  });

  it("normalizes permission failures", () => {
    const result = normalizeGoogleError(Object.assign(new Error("Insufficient Permission"), { code: 403 }));
    expect(result.code).toBe("PERMISSION_DENIED");
  });
});

describe("GA4 metric registry", () => {
  it("uses ecommercePurchases instead of the invalid purchases metric", () => {
    expect(ga4Metric("ecommercePurchases")).toEqual({ name: "ecommercePurchases" });
    expect(GA4_METRIC_REGISTRY.ecommercePurchases.label).toBe("Purchases");
  });

  it("detects invalid GA4 metrics and dimensions", () => {
    const result = validateGa4ReportFields(["purchases", "activeUsers"], ["invalidDimension"]);
    expect(result.valid).toBe(false);
    expect(result.invalidMetrics).toContain("purchases");
  });

  it("handles zero denominators and finite percentages", () => {
    expect(safeDivide(10, 0)).toBe(0);
    expect(safeDivide(Number.NaN, 10)).toBe(0);
    expect(formatPercentage(0.25)).toBe("25.0%");
  });

  it("normalizes GA4 invalid metric errors as configuration errors", () => {
    const result = normalizeGoogleError(new Error("Field purchases is not a valid metric"));
    expect(result.code).toBe("CONFIGURATION_ERROR");
  });
});

describe("Derived engagement calculations", () => {
  it("calculates average engagement time", () => {
    const result = calculateAverageEngagementTime(1500, 1);
    expect(result).toBe(1500);
  });

  it("calculates average engagement time per session", () => {
    const result = calculateAverageEngagementTimePerSession(1500, 3);
    expect(result).toBe(500);
  });

  it("calculates derived average engagement metrics safely", () => {
    expect(calculateAverageEngagementTime(120, 4)).toBe(30);
    expect(calculateAverageEngagementTimePerSession(120, 3)).toBe(40);
    expect(calculateAverageEngagementTime(120, 0)).toBe(0);
  });

  it("never registers averageEngagementTime or purchases as native API metrics", () => {
    expect("averageEngagementTime" in GA4_METRIC_REGISTRY).toBe(false);
    expect("purchases" in GA4_METRIC_REGISTRY).toBe(false);
  });
});
