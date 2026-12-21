import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("authorized search provider reports", () => {
  it("does not attempt provider API calls when properties or credentials are absent", async () => {
    vi.stubEnv("GOOGLE_SEARCH_CONSOLE_PROPERTY", "");
    vi.stubEnv("GA4_PROPERTY_ID", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const { getAuthorizedSearchData } = await import("./authorizedSearchData");

    const result = await getAuthorizedSearchData();
    expect(result.searchConsole.status).toBe("not-configured");
    expect(result.analytics.status).toBe("not-configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never returns OAuth credentials in report results", async () => {
    vi.stubEnv("GOOGLE_SEARCH_CONSOLE_PROPERTY", "sc-domain:samachitta.com");
    vi.stubEnv("GA4_PROPERTY_ID", "571199531");
    vi.stubEnv("GOOGLE_CLIENT_ID", "client-id-value");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "private-secret-value");
    vi.stubEnv("GOOGLE_REFRESH_TOKEN", "private-refresh-token");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "insufficient_scope" }), { status: 400 })));
    const { getAuthorizedSearchData } = await import("./authorizedSearchData");

    const result = await getAuthorizedSearchData();
    const serialized = JSON.stringify(result);
    expect(result.searchConsole.status).toBe("error");
    expect(result.analytics.status).toBe("error");
    expect(serialized).not.toContain("private-secret-value");
    expect(serialized).not.toContain("private-refresh-token");
  });
});
