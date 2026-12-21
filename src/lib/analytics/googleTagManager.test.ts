import { afterEach, describe, expect, it, vi } from "vitest";
import { pushGtmEvent } from "./googleTagManager";
import { trackEvent } from "./trackEvent";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

function stubBrowser(consent = "granted") {
  const values = new Map<string, string>();
  const dataLayer: Array<Record<string, unknown>> = [];
  vi.stubGlobal("window", {
    localStorage: { getItem: () => consent },
    sessionStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    },
    dataLayer,
  });
  return dataLayer;
}

describe("GTM analytics delivery", () => {
  it("does not queue events until analytics consent is granted", () => {
    const dataLayer = stubBrowser("declined");
    expect(pushGtmEvent("page_view", { page_path: "/courses" })).toBe(false);
    expect(dataLayer).toHaveLength(0);
  });

  it("filters personal and wellness-response fields before queuing", () => {
    const dataLayer = stubBrowser();
    pushGtmEvent("page_view", {
      page_path: "/courses",
      email: "learner@example.com",
      assessment_response: "private response",
    } as never);

    expect(dataLayer).toEqual([{ event: "page_view", page_path: "/courses" }]);
  });

  it("deduplicates confirmed purchase events by transaction ID", () => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", "GTM-TEST123");
    const dataLayer = stubBrowser();
    const purchase = {
      transaction_id: "order-test-123",
      currency: "USD",
      value: 12.5,
      items: [{ item_id: "course-1", item_name: "mindfulness-intro", quantity: 1 }],
    };

    expect(trackEvent("purchase", purchase)).toBe(true);
    expect(trackEvent("purchase", purchase)).toBe(false);
    expect(dataLayer.filter((event) => event.event === "purchase")).toHaveLength(1);
  });
});
