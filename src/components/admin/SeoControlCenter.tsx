"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, Bot, Braces, Check, CircleAlert, ExternalLink, FileCheck2,
  FileSearch, MapPinned, RefreshCw, Search, Settings2, ShieldCheck,
} from "lucide-react";
import SeoManagement from "@/components/admin/SeoManagement";
import { seoIntents } from "@/data/seo/seoIntents";
import styles from "./SeoControlCenter.module.css";

type TabId = "overview" | "integrations" | "technical" | "sitemaps" | "intent" | "cities" | "geo" | "aeo" | "audit" | "settings";
type DiagnosticData = {
  checkedAt: string;
  productionOriginChecked: boolean;
  integrations: Record<string, {
    configured?: boolean;
    status?: string;
    note?: string;
    portalUrl?: string;
    containerId?: string | null;
    measurementId?: string | null;
    tagDetected?: boolean;
    scriptDetected?: boolean;
    ownership?: string;
    credentialsPresent?: boolean;
  }>;
  publicChecks: {
    homepage: { status: number | null; available: boolean };
    robots: { status: number | null; available: boolean; sitemapReference: boolean; aiCrawlerDirectives?: string[] };
    sitemap: { status: number | null; available: boolean; isIndex: boolean; xmlLooksValid?: boolean; childFiles: number; cityFiles: number; files?: string[] };
    llmsTxt: { status: number | null; available: boolean; contentType: string | null; bytes: number | null };
    llmsFullTxt: { status: number | null; available: boolean; contentType: string | null; bytes: number | null };
    llmsFullAlias: { status: number | null; available: boolean; contentType: string | null; bytes: number | null };
  };
  counts: { locations: number; countries: number; states: number; publishedCategories: number; indexableCourses: number; possibleCityCategoryCombinations: number };
};
type AuditResult = {
  auditedAt: string;
  sampledPages: number;
  scope: string;
  issues: Array<{ severity: "critical" | "warning" | "passed" | "not-checked"; url: string; message: string; recommendation?: string }>;
};
type SeoIntentPage = { title: string; path: string; url: string; type: string; metaTitle: string; metaDescription: string; canonicalUrl: string; indexable: boolean; status: string };
type SeoInventory = { metrics: { searchIntentPages: number; sitemapUrlCount: number; sitemapFileCount: number }; items: { pages: SeoIntentPage[]; intentPages: SeoIntentPage[] } };
type Props = { onViewCourses: () => void; onViewBlogs: () => void };

const tabs: Array<{ id: TabId; label: string; icon: typeof Activity }> = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "integrations", label: "Integrations", icon: ShieldCheck },
  { id: "technical", label: "Technical SEO", icon: Search },
  { id: "sitemaps", label: "Sitemap Management", icon: FileCheck2 },
  { id: "intent", label: "Search Intent", icon: FileSearch },
  { id: "cities", label: "City SEO", icon: MapPinned },
  { id: "geo", label: "AI Search & GEO", icon: Bot },
  { id: "aeo", label: "AEO & Structured Data", icon: Braces },
  { id: "audit", label: "SEO Audit", icon: CircleAlert },
  { id: "settings", label: "Settings", icon: Settings2 },
];

const integrations = [
  { key: "searchConsole", title: "Google Search Console", href: "https://search.google.com/search-console", needsTag: true },
  { key: "tagManager", title: "Google Tag Manager", href: "https://tagmanager.google.com/", needsTag: false },
  { key: "analytics", title: "Google Analytics 4", href: "https://analytics.google.com/", needsTag: false },
  { key: "bing", title: "Bing Webmaster Tools", href: "https://www.bing.com/webmasters/", needsTag: true },
] as const;

function stateLabel(status?: string, configured?: boolean) {
  if (status === "installed") return "Installed";
  if (status === "active") return "Active";
  if (status === "connected") return "Connected";
  if (status === "error") return "Error";
  return configured ? "Configured" : "Not Configured";
}

function Metric({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <article className={styles.metric}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</article>;
}

export default function SeoControlCenter({ onViewCourses, onViewBlogs }: Props) {
  const [active, setActive] = useState<TabId>("overview");
  const [diagnostics, setDiagnostics] = useState<DiagnosticData | null>(null);
  const [inventory, setInventory] = useState<SeoInventory | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [cacheRefreshing, setCacheRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [response, inventoryResponse] = await Promise.all([
        fetch("/api/admin/seo/integrations/status", { cache: "no-store" }),
        fetch("/api/admin/seo", { cache: "no-store" }),
      ]);
      const [result, inventoryResult] = await Promise.all([response.json(), inventoryResponse.json()]);
      if (!response.ok) throw new Error(result.error || "Diagnostics could not be loaded.");
      if (!inventoryResponse.ok) throw new Error(inventoryResult.error || "SEO inventory could not be loaded.");
      setDiagnostics(result as DiagnosticData);
      setInventory(inventoryResult as SeoInventory);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Diagnostics could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void refresh(); }, 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const runAudit = async () => {
    setAuditing(true);
    setError("");
    try {
      const response = await fetch("/api/admin/seo/audit", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "SEO audit could not be completed.");
      setAudit(result as AuditResult);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "SEO audit could not be completed.");
    } finally {
      setAuditing(false);
    }
  };

  const refreshSeoCache = async () => {
    setCacheRefreshing(true);
    setError("");
    try {
      const response = await fetch("/api/admin/seo", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "SEO cache could not be refreshed.");
      await refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "SEO cache could not be refreshed.");
    } finally {
      setCacheRefreshing(false);
    }
  };

  const groupedIntents = useMemo(() => {
    const groups = new Map<string, typeof seoIntents>();
    for (const intent of seoIntents) groups.set(intent.category, [...(groups.get(intent.category) ?? []), intent]);
    return [...groups.entries()];
  }, []);

  const issueCount = audit?.issues.filter((item) => item.severity === "critical" || item.severity === "warning").length;

  return (
    <section className={styles.shell} aria-labelledby="seo-control-title">
      <header className={styles.header}>
        <div>
          <span className={styles.kicker}>Search visibility control center</span>
          <h1 id="seo-control-title">SEO, AEO &amp; GEO</h1>
          <p>Monitor public search configuration and content accessibility. External ownership and traffic are shown only when independently verified.</p>
        </div>
        <button type="button" className={styles.refresh} onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={17} className={loading ? styles.spinning : ""} /> {loading ? "Checking…" : "Refresh status"}
        </button>
      </header>

      <nav className={styles.tabs} aria-label="SEO control center sections">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" className={active === id ? styles.activeTab : ""} onClick={() => setActive(id)} aria-current={active === id ? "page" : undefined}><Icon size={16} />{label}</button>)}
      </nav>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {diagnostics && <p className={styles.checkedAt}>Last checked {new Date(diagnostics.checkedAt).toLocaleString()} {diagnostics.productionOriginChecked ? "· production origin checked" : "· production check unavailable"}</p>}

      {active === "overview" && <SeoManagement onViewCourses={onViewCourses} onViewBlogs={onViewBlogs} />}

      {active === "integrations" && <div className={styles.panel}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>Credentials are configuration, not proof</span><h2>Integration status</h2></div><button type="button" className={styles.secondary} onClick={() => void refresh()} disabled={loading}>Run diagnostic check</button></div>
        <div className={styles.cards}>
          {integrations.map(({ key, title, href, needsTag }) => {
            const item = diagnostics?.integrations[key];
            const label = stateLabel(item?.status, item?.configured);
            const value = key === "tagManager" ? item?.containerId : key === "analytics" ? item?.measurementId : undefined;
            const installed = needsTag ? Boolean(item?.tagDetected) : key === "tagManager" ? Boolean(item?.scriptDetected) : false;
            return <article key={key} className={styles.integrationCard}>
              <div className={styles.cardTop}><h3>{title}</h3><span className={item?.configured ? styles.statusConfigured : styles.statusMissing}>{label}</span></div>
              {value && <p className={styles.idValue}>{key === "tagManager" ? "Container" : "Measurement ID"}: <strong>{value}</strong></p>}
              {needsTag && <p className={styles.lineState}>Production verification tag: <strong>{diagnostics?.productionOriginChecked ? installed ? "Detected" : "Not detected" : "Not checked"}</strong></p>}
              {key === "tagManager" && <p className={styles.lineState}>Production script: <strong>{diagnostics?.productionOriginChecked ? installed ? "Detected" : "Consent-gated; not present in static HTML" : "Not checked"}</strong></p>}
              {key === "analytics" && <p className={styles.lineState}>Event delivery: <strong>Not verified</strong> · GTM is the only supported GA4 transport.</p>}
              <p className={styles.note}>{item?.note || "Loading integration state…"}</p>
              <div className={styles.actions}><a className={styles.secondary} href={item?.portalUrl || href} target="_blank" rel="noreferrer">Open service <ExternalLink size={14} /></a>{key === "tagManager" && <button className={styles.secondary} type="button" onClick={() => void refresh()}>Test installation</button>}</div>
            </article>;
          })}
        </div>
        <p className={styles.disclaimer}>Ownership stays unverified until confirmed inside each provider. No tracking is loaded on private admin, dashboard or coach routes. Third-party tags load only after analytics consent. In GTM, configure GA4 to disable automatic page_view and use this app&apos;s pathname event to avoid duplicate page views.</p>
      </div>}

      {active === "technical" && <div className={styles.panel}>
        <span className={styles.kicker}>Evidence-based checks</span><h2>Technical SEO</h2>
        <div className={styles.metrics}>
          <Metric label="Homepage" value={diagnostics?.publicChecks.homepage.available ? `HTTP ${diagnostics.publicChecks.homepage.status}` : "Unavailable / not checked"} />
          <Metric label="Robots.txt" value={diagnostics?.publicChecks.robots.available ? `HTTP ${diagnostics.publicChecks.robots.status}` : "Unavailable / not checked"} />
          <Metric label="Sitemap index" value={diagnostics?.publicChecks.sitemap.available ? diagnostics.publicChecks.sitemap.xmlLooksValid ? "Available · XML shape valid" : "Available · validity incomplete" : "Unavailable / not checked"} />
          <Metric label="Representative page audit" value={audit ? `${audit.sampledPages} pages sampled` : "Not checked"} />
        </div>
        <div className={styles.checkList}>{["Meta title and description", "Canonical URL", "H1 presence and count", "Robots directives", "Open Graph and Twitter metadata", "JSON-LD parse validity", "Duplicate sampled titles and descriptions", "Sampled internal links"].map((check) => <p key={check}><Check size={16} /> {check}: {audit ? "Checked on the limited sample" : "Not checked yet; run an SEO audit"}</p>)}{["Image alt attributes", "Complete redirect chains", "Mobile accessibility", "All internal links", "Unsupported ranking claims in the entire site"].map((check) => <p key={check}><CircleAlert size={16} /> {check}: Not fully checked by the current bounded audit</p>)}</div>
        <p className={styles.disclaimer}>No aggregate SEO score is calculated. Audit results describe a maximum 12-page production sample and are not a full-site crawl.</p>
      </div>}

      {active === "sitemaps" && <div className={styles.panel}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>Live public endpoints</span><h2>Sitemap management</h2></div><button className={styles.secondary} type="button" onClick={() => void refreshSeoCache()} disabled={cacheRefreshing}>{cacheRefreshing ? "Refreshing…" : "Refresh SEO cache"}</button></div>
        <div className={styles.metrics}><Metric label="Sitemap index" value={diagnostics?.publicChecks.sitemap.available ? `HTTP ${diagnostics.publicChecks.sitemap.status}` : "Unavailable / not checked"} /><Metric label="Generated sitemap files" value={diagnostics?.publicChecks.sitemap.childFiles ?? "Unavailable"} /><Metric label="City sitemap files" value={diagnostics?.publicChecks.sitemap.cityFiles ?? "Unavailable"} /></div>
        <div className={styles.endpoint}><div><strong>/sitemap.xml</strong><small>Dynamic sitemap index · checked against production</small></div><a href="/sitemap.xml" target="_blank" rel="noreferrer">Open <ExternalLink size={14} /></a></div>
        {(diagnostics?.publicChecks.sitemap.files ?? []).map((path) => <div className={styles.endpoint} key={path}><div><strong>{path}</strong><small>Generated by the existing sitemap architecture · individual child availability not checked in this diagnostic</small></div><a href={path} target="_blank" rel="noreferrer">Open <ExternalLink size={14} /></a></div>)}
        <p className={styles.disclaimer}>The index links the existing main, course, blog, coach, resource, city, intent, topic and learning sitemap groups. URL inclusion does not imply search-engine indexing.</p>
      </div>}

      {active === "intent" && <div className={styles.panel}>
        <span className={styles.kicker}>Centralized landing page definitions</span><h2>Search intent inventory</h2>
        <div className={styles.metrics}><Metric label="Eligible search-intent pages" value={inventory?.metrics.searchIntentPages ?? "Checking…"} /><Metric label="Sitemap URLs" value={inventory?.metrics.sitemapUrlCount ?? "Checking…"} /><Metric label="Sitemap files" value={inventory?.metrics.sitemapFileCount ?? "Checking…"} /></div>
        <p className={styles.disclaimer}>“Best” and “top” query intents are informational comparison guides, not claims that SamaChitta is No. 1 or highest-rated. A route is indexable and listed in a sitemap only when its category and published course evidence pass the same rules used by sitemap generation.</p>
        <div className={styles.cards}>{groupedIntents.map(([category, items]) => <article className={styles.integrationCard} key={category}><h3>{category}</h3><ul className={styles.intentList}>{items.map((item) => {
          const path = `/courses/${item.category}/${item.slug}`;
          const generated = inventory?.items.intentPages.find((page) => page.path === path);
          const sitemapPath = `/sitemaps/intent/${item.category}/1.xml`;
          const inSitemap = diagnostics?.publicChecks.sitemap.files?.includes(sitemapPath) === true;
          return <li key={`${item.category}-${item.slug}`}><strong>{item.title}</strong><span>{item.summary}</span><span className={generated ? styles.statusConfigured : styles.statusUnknown}>{generated ? "Eligible · indexable" : inventory ? "Not generated · evidence/category requirements not met" : "Checking eligibility…"}</span>{generated && <><span>Meta title: {generated.metaTitle}</span><span>Meta description: {generated.metaDescription}</span><a href={generated.canonicalUrl} target="_blank" rel="noreferrer">Preview landing page <ExternalLink size={13} /></a><span className={inSitemap ? styles.statusConfigured : styles.statusUnknown}>{inSitemap ? "Sitemap index includes intent file" : "Intent sitemap file not listed"}</span>{inSitemap && <a href={sitemapPath} target="_blank" rel="noreferrer">Open intent sitemap <ExternalLink size={13} /></a>}</>}</li>;
        })}</ul></article>)}</div>
      </div>}

      {active === "cities" && <div className={styles.panel}>
        <span className={styles.kicker}>Based on the existing city dataset</span><h2>City SEO</h2>
        <div className={styles.metrics}><Metric label="Countries" value={diagnostics?.counts.countries ?? "Unavailable"} /><Metric label="States / regions" value={diagnostics?.counts.states ?? "Unavailable"} /><Metric label="Dataset cities" value={diagnostics?.counts.locations ?? "Unavailable"} /><Metric label="Published course categories" value={diagnostics?.counts.publishedCategories ?? "Unavailable"} /><Metric label="Potential city/category paths" value={diagnostics?.counts.possibleCityCategoryCombinations ?? "Unavailable"} /><Metric label="Indexable courses" value={diagnostics?.counts.indexableCourses ?? "Unavailable"} /></div>
        <p className={styles.disclaimer}>Potential combinations are not an indexing count and can include URLs with insufficient course evidence. Open Overview to browse actual generated city URLs and categories.</p>
        <button className={styles.secondary} type="button" onClick={() => setActive("overview")}>Open city URL browser</button>
      </div>}

      {active === "geo" && <div className={styles.panel}>
        <span className={styles.kicker}>Crawler access and public reference files</span><h2>AI search &amp; GEO</h2>
        <div className={styles.cards}>{["ChatGPT search (OAI-SearchBot)", "Google AI Overviews", "Gemini", "Perplexity", "Microsoft Copilot", "Claude search"].map((name) => <article className={styles.smallCard} key={name}><h3>{name}</h3><p>Platform discovery or citation is not observable from this site diagnostic.</p><span className={styles.statusUnknown}>Not verified</span></article>)}</div>
        <h3 className={styles.subheading}>Public accessibility checks</h3>
        <div className={styles.metrics}><Metric label="robots.txt" value={diagnostics?.publicChecks.robots.available ? `HTTP ${diagnostics.publicChecks.robots.status}` : "Unavailable / not checked"} /><Metric label="llms.txt" value={diagnostics?.publicChecks.llmsTxt.available ? `Available · ${diagnostics.publicChecks.llmsTxt.bytes ?? "?"} bytes` : "Unavailable / not checked"} /><Metric label="llms-full.txt" value={diagnostics?.publicChecks.llmsFullTxt.available ? `Available · ${diagnostics.publicChecks.llmsFullTxt.bytes ?? "?"} bytes` : "Unavailable / not checked"} /></div>
        <div className={styles.checkList}>{(diagnostics?.publicChecks.robots.aiCrawlerDirectives ?? []).map((rule, index) => <p key={`${rule}-${index}`}>{rule}</p>)}</div>
        <p className={styles.disclaimer}>Search/retrieval crawler directives are distinct from model-training directives. These checks do not imply indexing, recommendation, citation or AI platform access.</p>
      </div>}

      {active === "aeo" && <div className={styles.panel}>
        <span className={styles.kicker}>Structured answers and crawlable content</span><h2>AEO &amp; structured data</h2>
        <div className={styles.metrics}><Metric label="Root Organization schema" value="Rendered" note="Present in the root JSON-LD graph" /><Metric label="Root WebSite schema" value="Rendered" note="Present in the root JSON-LD graph" /><Metric label="Structured data inventory" value="Available in Overview" note="Inventory count is not schema validation" /></div>
        <div className={styles.schemaList}>{["Organization", "WebSite", "WebPage", "BreadcrumbList", "Course / Offer", "Article / BlogPosting", "Person", "VideoObject", "FAQPage where appropriate"].map((schema) => <span key={schema}>{schema}<small>{schema === "Organization" || schema === "WebSite" ? "Present at root" : "Page-specific validation not yet checked"}</small></span>)}</div>
        <p className={styles.disclaimer}>Rich-result eligibility is controlled by search engines. Structured data must accurately describe visible page content; no rich-result guarantee is made.</p>
      </div>}

      {active === "audit" && <div className={styles.panel}>
        <div className={styles.sectionHeading}><div><span className={styles.kicker}>Bounded production sample</span><h2>SEO audit</h2></div><button className={styles.refresh} type="button" onClick={() => void runAudit()} disabled={auditing}><RefreshCw size={16} className={auditing ? styles.spinning : ""} />{auditing ? "Auditing…" : "Run SEO audit"}</button></div>
        <p className={styles.disclaimer}>Checks up to 12 fixed public routes with low concurrency, timeouts and a fixed official origin. No arbitrary URL crawling or historical database storage. All unsupported checks remain explicitly unverified.</p>
        {audit && <><div className={styles.metrics}><Metric label="Pages sampled" value={audit.sampledPages} /><Metric label="Critical / warning findings" value={issueCount ?? 0} /><Metric label="Audit completed" value={new Date(audit.auditedAt).toLocaleString()} /></div><p className={styles.disclaimer}>{audit.scope}</p><div className={styles.auditList}>{audit.issues.map((item, index) => <article key={`${item.url}-${item.message}-${index}`}><span className={item.severity === "critical" ? styles.critical : item.severity === "warning" ? styles.warning : item.severity === "passed" ? styles.passed : styles.statusUnknown}>{item.severity}</span><div><strong>{item.message}</strong><a href={item.url} target="_blank" rel="noreferrer">{item.url} <ExternalLink size={13} /></a>{item.recommendation && <p>{item.recommendation}</p>}</div></article>)}</div></>}
      </div>}

      {active === "settings" && <div className={styles.panel}>
        <span className={styles.kicker}>Read-only configuration</span><h2>Integration settings</h2>
        <div className={styles.checkList}><p><Check size={16} /> Public site URL is format-validated and uses the production fallback when invalid.</p><p><Check size={16} /> Verification metadata and public IDs are read from environment variables.</p><p><Check size={16} /> GTM and GA4 events require user analytics consent.</p><p><Check size={16} /> OAuth credentials and API keys stay server-side; this dashboard never returns their values.</p><p><CircleAlert size={16} /> Environment variables cannot be edited from this interface. Configure them in the deployment environment and redeploy.</p></div>
        <div className={styles.cards}>{integrations.map(({ key, title }) => { const item = diagnostics?.integrations[key]; return <Metric key={key} label={title} value={stateLabel(item?.status, item?.configured)} note={item?.configured ? "Configuration value format validated" : "Required public configuration missing or invalid"} />; })}</div>
      </div>}
    </section>
  );
}
