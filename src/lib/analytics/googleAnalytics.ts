import type { AnalyticsEventName, AnalyticsEventPayload } from "./analyticsEvents";
import { getPublicAnalyticsConfig } from "./analyticsConfig";
import { hasAnalyticsConsent, pushGtmEvent, sanitizeAnalyticsPayload } from "./googleTagManager";

// Prefer GTM when configured. Direct GA4 is an exclusive fallback, never a parallel tracker.
export function trackGa4Event<T extends AnalyticsEventName>(
  eventName: T,
  payload: AnalyticsEventPayload<T>,
): boolean {
  const config = getPublicAnalyticsConfig();
  if (config.gtmId) return pushGtmEvent(eventName, payload);
  if (!hasAnalyticsConsent() || !config.gaMeasurementId || typeof window === "undefined") return false;
  const safePayload = sanitizeAnalyticsPayload(payload);
  if (window.gtag) {
    window.gtag("event", eventName, safePayload);
  } else {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(["event", eventName, safePayload]);
  }
  return true;
}
