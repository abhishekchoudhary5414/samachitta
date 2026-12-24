"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { ANALYTICS_CONSENT_EVENT, getPublicAnalyticsConfig } from "@/lib/analytics/analyticsConfig";
import { hasAnalyticsConsent, initializeGtmDataLayer, pushGtmEvent } from "@/lib/analytics/googleTagManager";
import { trackEvent } from "@/lib/analytics/trackEvent";

const GoogleAnalytics = dynamic(
  () => import("@next/third-parties/google").then((module) => module.GoogleAnalytics),
  { ssr: false },
);
const GoogleTagManager = dynamic(
  () => import("@next/third-parties/google").then((module) => module.GoogleTagManager),
  { ssr: false },
);

const config = getPublicAnalyticsConfig();

export default function ConsentAwareTagManager() {
  const pathname = usePathname();
  const [consent, setConsent] = useState(false);
  const lastTrackedPath = useRef("");

  useEffect(() => {
    const update = () => setConsent(hasAnalyticsConsent());
    update();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  useEffect(() => {
    if (!consent || !pathname || pathname.startsWith("/admin") || pathname.startsWith("/dashboard") || pathname.startsWith("/coach")) return;
    if (config.gtmId) initializeGtmDataLayer();
    if (lastTrackedPath.current === pathname) return;
    if (config.gtmId) {
      pushGtmEvent("page_view", { page_path: pathname, page_title: document.title });
    } else if (config.gaMeasurementId && lastTrackedPath.current) {
      // The official GA component sends the first page view; subsequent App Router changes are explicit.
      trackEvent("page_view", { page_path: pathname, page_title: document.title });
    }
    lastTrackedPath.current = pathname;
  }, [consent, pathname]);

  if (!consent || pathname?.startsWith("/admin") || pathname?.startsWith("/dashboard") || pathname?.startsWith("/coach")) return null;
  if (config.gtmId && config.gaMeasurementId) {
    return (
      <>
        <GoogleTagManager gtmId={config.gtmId} dataLayerName="dataLayer" />
        <GoogleAnalytics gaId={config.gaMeasurementId} dataLayerName="dataLayer" />
      </>
    );
  }
  if (config.gtmId) return <GoogleTagManager gtmId={config.gtmId} dataLayerName="dataLayer" />;
  if (config.gaMeasurementId) return <GoogleAnalytics gaId={config.gaMeasurementId} dataLayerName="dataLayer" />;
  return null;
}
