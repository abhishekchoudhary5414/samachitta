"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./AnalyticsTracker.module.css";
import { ANALYTICS_CONSENT_EVENT, ANALYTICS_CONSENT_KEY } from "@/lib/analytics/analyticsConfig";

const VISITOR_KEY = "samachitta_visitor_id";
const SESSION_KEY = "samachitta_session_id";
const SESSION_TS_KEY = "samachitta_session_ts";
const CONSENT_KEY = ANALYTICS_CONSENT_KEY;
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

function getOrCreateIds(): { visitorId: string; sessionId: string } {
  let visitorId = localStorage.getItem(VISITOR_KEY);
  if (!visitorId) {
    visitorId = `VIS-${crypto.randomUUID()}`;
    localStorage.setItem(VISITOR_KEY, visitorId);
  }

  const now = Date.now();
  const lastTs = Number(localStorage.getItem(SESSION_TS_KEY) || 0);
  let sessionId = localStorage.getItem(SESSION_KEY);
  if (!sessionId || now - lastTs > SESSION_TIMEOUT_MS) {
    sessionId = `SES-${crypto.randomUUID()}`;
    localStorage.setItem(SESSION_KEY, sessionId);
  }
  localStorage.setItem(SESSION_TS_KEY, String(now));
  return { visitorId, sessionId };
}

function getDeviceInfo() {
  const ua = navigator.userAgent;
  const deviceCategory = /Mobi|Android/i.test(ua)
    ? "Mobile"
    : /Tablet|iPad/i.test(ua)
    ? "Tablet"
    : "Desktop";
  const browser = /Chrome/i.test(ua)
    ? "Chrome"
    : /Firefox/i.test(ua)
    ? "Firefox"
    : /Safari/i.test(ua)
    ? "Safari"
    : "Other";
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Mac/i.test(ua)
    ? "macOS"
    : /Linux/i.test(ua)
    ? "Linux"
    : /Android|iOS/i.test(ua)
    ? "Mobile OS"
    : "Other";
  return { deviceCategory, browser, os };
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"unknown" | "granted" | "declined">(
    "unknown"
  );
  const lastPathRef = useRef<string>("");

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const saved = localStorage.getItem(CONSENT_KEY);
      if (saved === "granted" || saved === "declined") setConsent(saved);
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (consent !== "granted" || !pathname || pathname.startsWith("/admin")) {
      return;
    }
    if (lastPathRef.current === pathname) return;
    lastPathRef.current = pathname;

    const { visitorId, sessionId } = getOrCreateIds();
    const { deviceCategory, browser, os } = getDeviceInfo();
    const params = new URLSearchParams(window.location.search);

    fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        visitorId,
        sessionId,
        eventType: "PAGE_VIEW",
        pagePath: pathname,
        pageTitle: document.title,
        deviceCategory,
        browser,
        os,
        referrer: document.referrer || undefined,
        utmSource: params.get("utm_source") || undefined,
        utmMedium: params.get("utm_medium") || undefined,
        utmCampaign: params.get("utm_campaign") || undefined,
      }),
    }).catch(() => {});
  }, [consent, pathname]);

  useEffect(() => {
    if (consent !== "granted") return;
    const handleClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(
        "[data-analytics-event]"
      ) as HTMLElement | null;
      if (!target) return;

      const { visitorId, sessionId } = getOrCreateIds();
      const { deviceCategory } = getDeviceInfo();
      const payload = JSON.stringify({
        visitorId,
        sessionId,
        eventType: "CLICK",
        eventName: target.dataset.analyticsEvent,
        elementId: target.dataset.analyticsId || target.id || undefined,
        elementLabel: target.textContent?.trim().slice(0, 60) || undefined,
        pagePath: window.location.pathname,
        deviceCategory,
      });

      if (navigator.sendBeacon) {
        navigator.sendBeacon("/api/analytics/track", payload);
      } else {
        fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: payload,
        }).catch(() => {});
      }
    };

    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [consent]);

  if (consent !== "unknown") return null;

  return (
    <div className={styles.banner} role="dialog" aria-label="Privacy consent">
      <p className={styles.text}>
        We use privacy-respecting first-party analytics to improve your
        mindfulness experience.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(CONSENT_KEY, "declined");
            window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
            setConsent("declined");
          }}
          className={styles.declineBtn}
        >
          Decline
        </button>
        <button
          type="button"
          onClick={() => {
            localStorage.setItem(CONSENT_KEY, "granted");
            window.dispatchEvent(new Event(ANALYTICS_CONSENT_EVENT));
            setConsent("granted");
          }}
          className={styles.acceptBtn}
        >
          Accept
        </button>
      </div>
    </div>
  );
}
