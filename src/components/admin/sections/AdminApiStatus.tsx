"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Camera,
  CalendarDays,
  CreditCard,
  Database,
  Globe2,
  HardDrive,
  Mail,
  Radio,
  RefreshCw,
  SearchCheck,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import styles from "./AdminApiStatus.module.css";

type ServiceId =
  | "database"
  | "ably"
  | "smtp"
  | "razorpay"
  | "currency-rates"
  | "google-drive"
  | "google-calendar"
  | "search-console"
  | "analytics-data"
  | "analytics-admin"
  | "tag-manager"
  | "indexnow"
  | "instagram";

type ServiceCategory = "Core" | "Google APIs" | "SEO & Social";
type ServiceStatus =
  | "Connected"
  | "Available"
  | "Configured"
  | "Not Configured"
  | "Disabled"
  | "Authentication Failed"
  | "Permission Denied"
  | "Quota Exceeded"
  | "API Disabled"
  | "Property Not Found"
  | "Container Not Found"
  | "Configuration Error"
  | "Unavailable";

interface ApiService {
  id: ServiceId;
  name: string;
  category: ServiceCategory;
  status: ServiceStatus;
  message: string;
  checkType: "connection" | "configuration";
}

interface ApiStatusResponse {
  checkedAt: string;
  services: ApiService[];
  error?: string;
}

const SERVICE_ICONS: Record<ServiceId, LucideIcon> = {
  database: Database,
  ably: Radio,
  smtp: Mail,
  razorpay: CreditCard,
  "currency-rates": Globe2,
  "google-drive": HardDrive,
  "google-calendar": CalendarDays,
  "search-console": SearchCheck,
  "analytics-data": BarChart3,
  "analytics-admin": Settings2,
  "tag-manager": Globe2,
  indexnow: Activity,
  instagram: Camera,
};

const CATEGORIES: ServiceCategory[] = ["Core", "Google APIs", "SEO & Social"];

function statusTone(status: ServiceStatus): "good" | "bad" | "neutral" {
  if (status === "Connected" || status === "Available") return "good";
  if (
    status === "Authentication Failed" ||
    status === "Permission Denied" ||
    status === "Quota Exceeded" ||
    status === "API Disabled" ||
    status === "Property Not Found" ||
    status === "Container Not Found" ||
    status === "Configuration Error" ||
    status === "Unavailable"
  ) {
    return "bad";
  }
  return "neutral";
}

export default function AdminApiStatus() {
  const [data, setData] = useState<ApiStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/api-status", { cache: "no-store" });
      const result = (await response.json()) as ApiStatusResponse;
      if (!response.ok) throw new Error(result.error || "Unable to load API status.");
      setData(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load API status.");
    } finally {
      setLoading(false);
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const services = data?.services ?? [];
  const needsAttention = services.filter((service) => statusTone(service.status) === "bad").length;
  const connected = services.filter((service) => statusTone(service.status) === "good").length;
  const configurationOnly = services.filter((service) => service.checkType === "configuration").length;

  return (
    <section className={styles.section} aria-labelledby="api-status-heading" aria-busy={loading}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}><Activity size={15} aria-hidden="true" />System health</span>
          <h2 id="api-status-heading" className={styles.title}>API Status</h2>
          <p className={styles.intro}>
            Live, read-only checks for connected services. Configuration-only integrations are clearly labeled when a safe connection probe is not available.
          </p>
        </div>
        <button type="button" className={styles.refresh} onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={16} aria-hidden="true" className={loading ? styles.spinning : undefined} />
          {loading ? "Checking…" : "Refresh status"}
        </button>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}

      {data && (
        <div className={styles.summary} aria-live="polite">
          <div className={styles.summaryItem}><strong>{connected}</strong><span>Connected</span></div>
          <div className={styles.summaryItem}><strong>{needsAttention}</strong><span>Needs attention</span></div>
          <div className={styles.summaryItem}><strong>{configurationOnly}</strong><span>Configuration-only checks</span></div>
          <p className={styles.checked}>
            Last checked{" "}
            <time dateTime={data.checkedAt}>{new Date(data.checkedAt).toLocaleString()}</time>
          </p>
        </div>
      )}

      {loading && !data ? (
        <p className={styles.loading} role="status">Checking configured services…</p>
      ) : (
        CATEGORIES.map((category) => {
          const categoryServices = services.filter((service) => service.category === category);
          if (!categoryServices.length) return null;
          return (
            <section key={category} className={styles.group} aria-labelledby={`api-status-${category.replaceAll(" ", "-")}`}>
              <h3 id={`api-status-${category.replaceAll(" ", "-")}`} className={styles.groupTitle}>{category}</h3>
              <div className={styles.grid}>
                {categoryServices.map((service) => {
                  const Icon = SERVICE_ICONS[service.id];
                  const tone = statusTone(service.status);
                  return (
                    <article key={service.id} className={styles.card} data-tone={tone}>
                      <div className={styles.cardTop}>
                        <span className={styles.icon}><Icon size={19} aria-hidden="true" /></span>
                        <span className={`${styles.badge} ${styles[tone]}`}>
                          <span className={styles.dot} aria-hidden="true" />
                          {service.status}
                        </span>
                      </div>
                      <h4 className={styles.serviceName}>{service.name}</h4>
                      <p className={styles.message}>{service.message}</p>
                      {service.checkType === "configuration" && (
                        <span className={styles.checkType}><ShieldCheck size={13} aria-hidden="true" />Configuration only</span>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </section>
  );
}
