import { ANALYTICS_CONSENT_KEY } from "./analyticsConfig";
import type { AnalyticsEventName, AnalyticsEventPayload } from "./analyticsEvents";

declare global {
  interface Window {
    dataLayer?: Array<unknown>;
    gtag?: (...args: unknown[]) => void;
  }
}

const BLOCKED_KEYS = /email|phone|name|address|assessment|mental|wellness.?response|health|user.?id|visitor.?id|session.?id/i;

export function sanitizeAnalyticsPayload(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeAnalyticsPayload);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !BLOCKED_KEYS.test(key))
      .map(([key, item]) => [key, sanitizeAnalyticsPayload(item)]),
  );
}

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(ANALYTICS_CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}

export function initializeGtmDataLayer(): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || ((...args: unknown[]) => {
    window.dataLayer?.push(args);
  });
  window.gtag("js", new Date());
}

export function pushGtmEvent<T extends AnalyticsEventName>(
  eventName: T,
  payload: AnalyticsEventPayload<T>,
): boolean {
  if (!hasAnalyticsConsent() || typeof window === "undefined") return false;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...(sanitizeAnalyticsPayload(payload) as Record<string, unknown>) });
  return true;
}
