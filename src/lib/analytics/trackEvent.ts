import type { AnalyticsEventName, AnalyticsEventPayload } from "./analyticsEvents";
import { trackGa4Event } from "./googleAnalytics";

const PURCHASE_DEDUPE_PREFIX = "samachitta_ga4_purchase_";

export function trackEvent<T extends AnalyticsEventName>(
  eventName: T,
  payload: AnalyticsEventPayload<T>,
): boolean {
  if (eventName === "purchase") {
    const transactionId = (payload as AnalyticsEventPayload<"purchase">).transaction_id;
    if (!transactionId) return false;
    if (typeof window !== "undefined") {
      const key = `${PURCHASE_DEDUPE_PREFIX}${transactionId}`;
      try {
        if (window.sessionStorage.getItem(key)) return false;
      } catch {
        // Storage may be disabled; GA4 can still deduplicate by transaction_id.
      }
      const sent = trackGa4Event(eventName, payload);
      if (sent) {
        try {
          window.sessionStorage.setItem(key, "1");
        } catch {
          // GA4 also deduplicates purchases by transaction_id.
        }
      }
      return sent;
    }
  }
  return trackGa4Event(eventName, payload);
}
