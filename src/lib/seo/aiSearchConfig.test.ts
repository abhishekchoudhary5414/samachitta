import { afterEach, describe, expect, it, vi } from "vitest";
import { AI_CRAWLERS, AI_PLATFORMS } from "@/data/seo/aiCrawlers";
import { AI_SEARCH_QUERIES } from "@/data/seo/aiSearchQueries";
import robots from "@/app/robots";
import { getIndexNowKey, isIndexNowEnabled, isIndexNowKeyRequest } from "./indexnow";

afterEach(() => vi.unstubAllEnvs());

describe("AI search policy and configuration", () => {
  it("keeps search, retrieval, training and product-control crawler types distinct", () => {
    expect(AI_CRAWLERS.find((item) => item.token === "OAI-SearchBot")?.purpose).toBe("search");
    expect(AI_CRAWLERS.find((item) => item.token === "ChatGPT-User")?.purpose).toBe("user-fetch");
    expect(AI_CRAWLERS.find((item) => item.token === "GPTBot")?.purpose).toBe("training");
    expect(AI_CRAWLERS.find((item) => item.token === "Google-Extended")?.ipVerification).toBe("not-an-http-crawler");
    expect(AI_PLATFORMS.map((platform) => platform.id)).toContain("google-ai-overviews");
    expect(AI_SEARCH_QUERIES.length).toBeGreaterThanOrEqual(12);
  });

  it("allows search bots while keeping model-training agents blocked by default", () => {
    vi.stubEnv("ALLOW_AI_TRAINING_CRAWLERS", "false");
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules.flat() : [config.rules];
    const named = rules.find((rule) => (Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent]).includes("OAI-SearchBot"));
    const training = rules.find((rule) => (Array.isArray(rule.userAgent) ? rule.userAgent : [rule.userAgent]).includes("GPTBot"));
    expect(named?.allow).toBe("/");
    expect(training?.disallow).toBe("/");
    expect(config.sitemap).toContain("/sitemap.xml");
  });

  it("serves IndexNow verification only for a valid key when enabled", () => {
    vi.stubEnv("INDEXNOW_KEY", "abcd1234-random-key");
    vi.stubEnv("INDEXNOW_ENABLED", "true");
    expect(getIndexNowKey()).toBe("abcd1234-random-key");
    expect(isIndexNowEnabled()).toBe(true);
    expect(isIndexNowKeyRequest("abcd1234-random-key")).toBe(true);
    expect(isIndexNowKeyRequest("wrong-key-000")).toBe(false);
    vi.stubEnv("INDEXNOW_ENABLED", "false");
    expect(isIndexNowEnabled()).toBe(false);
    expect(isIndexNowKeyRequest("abcd1234-random-key")).toBe(false);
  });
});
