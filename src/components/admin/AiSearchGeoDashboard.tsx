"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Activity, Bot, CheckCircle2, CircleAlert, ExternalLink, FileText, Globe, Plus, RefreshCw, Search, ShieldCheck, Trash2 } from "lucide-react";
import { AI_CRAWLERS, AI_PLATFORMS } from "@/data/seo/aiCrawlers";
import { AI_SEARCH_QUERIES } from "@/data/seo/aiSearchQueries";
import styles from "./AiSearchGeoDashboard.module.css";

type PublicCheck = { type: string; path: string; robots: string; status: number | null; http: string; metaRobots: string | null; xRobotsTag: string | null; canonical: string | null; serverRendered: boolean; indexDirective: string; note: string };
type Diagnostic = { platform: string; checkedAt: string; results: { crawler: string | null; status: string; checks: PublicCheck[]; crawlerPolicy?: Array<{ token: string; purpose: string; visibility: string; note: string; documentationUrl: string; ipVerification: string; ipVerificationUrl: string | null }>; diagnosticMode?: string } };
type Activity = { platform: string; crawlerToken: string; identityStatus: string; visits: number; lastObservedAt: string; bucketStart: string; path: string; status: number | null; responseTimeMs: number | null };
type Referral = { platform: string; visitors: number; sessions: number; courseViews: number | null; enrollments: number | null; conversionRate: number | null; revenue: number | null; landingPages: Array<{ path: string; sessions: number }> };
type Query = { id: string; query: string; enabled: boolean };
type Citation = { id: string; queryId: string; query: string; platform: string; method: string; brandMentioned: boolean; siteCited: boolean; citedUrl: string | null; evidence: string | null; modelInterface: string | null; searchLocation: string | null; observedAt: string };
type FileCheck = { status: number | null; available: boolean; contentType: string | null; bytes: number; lastModified: string | null };
type AuthorizedData = {
  searchConsole: { status: string; checkedAt: string | null; note: string; data: null | { property: string; clicks: number; impressions: number; ctr: number | null; averagePosition: number | null; topQueries: Array<{ query: string; clicks: number; impressions: number; ctr: number; position: number }>; topPages: Array<{ page: string; clicks: number; impressions: number; ctr: number; position: number }> } };
  analytics: { status: string; checkedAt: string | null; note: string; data: null | { propertyId: string; activeUsers: number; sessions: number; engagedSessions: number; totalRevenue: number; currencyCode: string; aiReferralSessions: number; aiReferralUsers: number; aiLandingPages: Array<{ page: string; sessions: number; activeUsers: number }> } };
};
type StatusData = { rangeDays: number; diagnostics: Diagnostic[]; siteDiagnostic: { checkedAt: string; results: { robots: { rules: string[]; status: number | null; available: boolean }; sitemap: { status: number | null; available: boolean; xmlValid: boolean; childFiles: number }; llmsTxt: { index: FileCheck; full: FileCheck; alternate: FileCheck }; trainingCrawlersAllowed: boolean } } | null; crawlerActivity: Activity[]; verifiedCrawlerVisits: number; referrals: { sampledSessions: number; sampleLimit: number; platforms: Referral[]; note: string }; citationObservations: Citation[]; indexNow: { configured: boolean; enabled: boolean; submissionsByStatus: Array<{ statusCode: number | null; count: number }>; lastSubmittedAt: string | null; note: string }; authorizedSearchData: AuthorizedData; dataLimitations: Record<string, string> };
type PublicStatus = { publicChecks: { robots: { status: number | null; available: boolean }; sitemap: { status: number | null; available: boolean }; llmsTxt: { status: number | null; available: boolean; contentType: string | null; bytes: number | null }; llmsFullTxt: { status: number | null; available: boolean; contentType: string | null; bytes: number | null } } };

const PLATFORMS = ["ChatGPT Search", "Google AI Overviews", "Gemini", "Perplexity", "Microsoft Copilot", "Claude Search"] as const;
const RANGE_OPTIONS = [{ value: "today", label: "Today" }, { value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }, { value: "custom", label: "Custom" }];
const platformIds: Record<string, string[]> = {
  openai: ["openai"], "google-ai-overviews": ["google"], gemini: ["google"], perplexity: ["perplexity"], microsoft: ["microsoft"], anthropic: ["anthropic"],
};
const referralPlatform: Record<string, string> = { openai: "ChatGPT", "google-ai-overviews": "Gemini", gemini: "Gemini", perplexity: "Perplexity", microsoft: "Microsoft Copilot", anthropic: "Claude" };
const platformUrls: Record<string, string> = { openai: "https://chatgpt.com/", "google-ai-overviews": "https://www.google.com/", gemini: "https://gemini.google.com/", perplexity: "https://www.perplexity.ai/", microsoft: "https://copilot.microsoft.com/", anthropic: "https://claude.ai/" };

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "ok" | "warn" | "error" | "neutral" }) {
  const cls = tone === "ok" ? styles.ok : tone === "warn" ? styles.warn : tone === "error" ? styles.errorBadge : styles.neutral;
  return <span className={`${styles.badge} ${cls}`}>{children}</span>;
}

function CardMetric({ label, value, note }: { label: string; value: string | number; note?: string }) {
  return <article className={styles.metric}><span>{label}</span><strong>{value}</strong>{note && <small>{note}</small>}</article>;
}

export default function AiSearchGeoDashboard() {
  const [data, setData] = useState<StatusData | null>(null);
  const [publicStatus, setPublicStatus] = useState<PublicStatus | null>(null);
  const [queries, setQueries] = useState<Query[]>([]);
  const [newQuery, setNewQuery] = useState("");
  const [range, setRange] = useState("30");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loading, setLoading] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [form, setForm] = useState({ queryId: "", platform: "ChatGPT Search", brandMentioned: false, siteCited: false, citedUrl: "", evidence: "", modelInterface: "", searchLocation: "" });

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rangeParams = new URLSearchParams({ range });
      if (range === "custom") {
        if (!customFrom || !customTo) throw new Error("Choose both custom date values to load that range.");
        rangeParams.set("from", new Date(`${customFrom}T00:00:00`).toISOString());
        rangeParams.set("to", new Date(`${customTo}T23:59:59.999`).toISOString());
      }
      const [statusResponse, queriesResponse, publicResponse] = await Promise.all([
        fetch(`/api/admin/seo/ai-search/status?${rangeParams}`, { cache: "no-store" }),
        fetch("/api/admin/seo/ai-search/queries", { cache: "no-store" }),
        fetch("/api/admin/seo/integrations/status", { cache: "no-store" }),
      ]);
      const [statusJson, queryJson, publicJson] = await Promise.all([statusResponse.json(), queriesResponse.json(), publicResponse.json()]);
      if (!statusResponse.ok) throw new Error(statusJson.error || "AI monitoring data could not be loaded.");
      if (!queriesResponse.ok) throw new Error(queryJson.error || "Search queries could not be loaded.");
      setData(statusJson as StatusData);
      setQueries(queryJson.queries as Query[]);
      setPublicStatus(publicJson as PublicStatus);
      if (!form.queryId && queryJson.queries[0]) setForm((current) => ({ ...current, queryId: queryJson.queries[0].id }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "AI monitoring data could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo, form.queryId]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const runDiagnostics = async () => {
    setRunning(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/seo/ai-search/status", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "AI search diagnostics failed.");
      setNotice(`Diagnostics completed at ${new Date(result.checkedAt).toLocaleString()}. These are synthetic checks, not platform crawler confirmation.`);
      await load();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "AI search diagnostics failed.");
    } finally {
      setRunning(false);
    }
  };

  const addQuery = async (event: FormEvent) => {
    event.preventDefault();
    const response = await fetch("/api/admin/seo/ai-search/queries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: newQuery }) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || "Could not add query."); return; }
    setNewQuery("");
    setForm((current) => ({ ...current, queryId: result.query.id }));
    setNotice("Query added. It is ready for manual checking in the consumer AI interface.");
    await load();
  };

  const removeQuery = async (id: string) => {
    const response = await fetch(`/api/admin/seo/ai-search/queries?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!response.ok) { setError("Could not disable this query."); return; }
    await load();
  };

  const saveCitation = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/seo/ai-search/citations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const result = await response.json();
    if (!response.ok) { setError(result.error || "Could not save manual observation."); return; }
    setForm((current) => ({ ...current, brandMentioned: false, siteCited: false, citedUrl: "", evidence: "", modelInterface: "", searchLocation: "" }));
    setNotice("Manual platform observation saved. This is not an API-verified citation.");
    await load();
  };

  const diagnosticByPlatform = useMemo(() => new Map((data?.diagnostics ?? []).map((item) => [item.platform, item])), [data]);
  const referrals = data?.referrals.platforms ?? [];
  const activities = data?.crawlerActivity ?? [];
  const citationRows = data?.citationObservations ?? [];
  const totalMentions = citationRows.filter((item) => item.brandMentioned).length;
  const totalCitations = citationRows.filter((item) => item.siteCited).length;
  const totalReferralVisitors = referrals.reduce((sum, item) => sum + item.visitors, 0);
  const totalSessions = referrals.reduce((sum, item) => sum + item.sessions, 0);
  const totalCourseViews = referrals.some((item) => item.courseViews !== null) ? referrals.reduce((sum, item) => sum + (item.courseViews ?? 0), 0) : null;
  const totalEnrollments = referrals.some((item) => item.enrollments !== null) ? referrals.reduce((sum, item) => sum + (item.enrollments ?? 0), 0) : null;
  const totalActivity = activities.reduce((sum, item) => sum + item.visits, 0);
  const activeCrawlers = new Set(activities.filter((item) => item.identityStatus === "VERIFIED_PUBLISHED_IP_RANGE").map((item) => item.crawlerToken)).size;
  const referredPages = activities.reduce<Map<string, number>>((map, row) => { map.set(row.path, (map.get(row.path) ?? 0) + row.visits); return map; }, new Map());
  const topCrawled = [...referredPages.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const dailyActivity = [...activities.reduce<Map<string, number>>((map, row) => {
    const day = row.bucketStart.slice(0, 10);
    map.set(day, (map.get(day) ?? 0) + row.visits);
    return map;
  }, new Map()).entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-14);
  const dailyCitations = [...citationRows.reduce<Map<string, number>>((map, row) => {
    const day = row.observedAt.slice(0, 10);
    map.set(day, (map.get(day) ?? 0) + 1);
    return map;
  }, new Map()).entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-14);
  const maxDailyActivity = Math.max(1, ...dailyActivity.map(([, count]) => count));
  const maxDailyCitations = Math.max(1, ...dailyCitations.map(([, count]) => count));
  const latestCheck = data?.diagnostics.reduce<string | null>((latest, item) => !latest || item.checkedAt > latest ? item.checkedAt : latest, null);
  const latestReferral = Math.max(1, ...referrals.map((item) => item.sessions));

  return (
    <div className={styles.root}>
      <header className={styles.hero}>
        <div><span className={styles.kicker}>Evidence-first monitoring</span><h2>AI Search &amp; GEO</h2><p>Separate robots policy, simulated accessibility, observed request logs, referrals and manual consumer-product citation notes.</p></div>
        <div className={styles.heroActions}>
          <label className={styles.rangeSelect}><span>Date range</span><select value={range} onChange={(event) => setRange(event.target.value)}>{RANGE_OPTIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
          {range === "custom" && <div className={styles.customDates}><label>From<input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} /></label><label>To<input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} /></label></div>}
          <button type="button" className={styles.primaryButton} onClick={() => void runDiagnostics()} disabled={running || loading}><RefreshCw size={16} className={running ? styles.spin : ""} />{running ? "Checking…" : "Run diagnostics"}</button>
        </div>
      </header>
      {error && <p className={styles.alert} role="alert">{error}</p>}
      {notice && <p className={styles.notice} role="status">{notice}</p>}

      <section className={styles.metrics} aria-label="AI monitoring summary">
        <CardMetric label="Platforms monitored" value={AI_PLATFORMS.length} note="Separate product cards; no indexing claim" />
        <CardMetric label="Search crawlers accessible" value={data ? AI_PLATFORMS.filter((platform) => { const status = diagnosticByPlatform.get(platform.id)?.results.status; return status === "Allowed"; }).length : "Unavailable"} note="Robots policy + synthetic fetch only" />
        <CardMetric label="Verified crawler visits" value={data?.verifiedCrawlerVisits ?? "Unavailable"} note="Official IP range match from trusted log ingest" />
        <CardMetric label="AI referral visitors" value={data ? totalReferralVisitors : "Unavailable"} note={`${totalSessions} consented sessions sampled`} />
        <CardMetric label="Observed mentions / citations" value={`${totalMentions} / ${totalCitations}`} note="Manual consumer-interface notes in range" />
        <CardMetric label="AI referral conversions" value={totalEnrollments ?? "Not measured"} note={`Course views: ${totalCourseViews ?? "Not measured"}; revenue: not measured`} />
        <CardMetric label="Last diagnostic" value={latestCheck ? new Date(latestCheck).toLocaleString() : "Not checked"} />
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Synthetic accessibility is not platform indexing</span><h3>Platform diagnostics</h3></div><span className={styles.subtle}>{loading ? "Refreshing…" : latestCheck ? `Latest: ${new Date(latestCheck).toLocaleString()}` : "No diagnostic results yet"}</span></div>
        <div className={styles.platformGrid}>
          {AI_PLATFORMS.map((platform) => {
            const diagnostic = diagnosticByPlatform.get(platform.id);
            const result = diagnostic?.results;
            const primary = result?.checks.find((check) => check.type === "homepage");
            const relatedIds = platformIds[platform.id] ?? [];
            const rows = activities.filter((activity) => relatedIds.includes(activity.platform));
            const visits = rows.reduce((sum, row) => sum + row.visits, 0);
            const verified = rows.filter((row) => row.identityStatus === "VERIFIED_PUBLISHED_IP_RANGE").reduce((sum, row) => sum + row.visits, 0);
            const citationCount = citationRows.filter((item) => item.platform === platform.name && item.siteCited).length;
            const mentionCount = citationRows.filter((item) => item.platform === platform.name && item.brandMentioned).length;
            const lastVisit = rows.reduce<string | null>((latest, item) => !latest || item.lastObservedAt > latest ? item.lastObservedAt : latest, null);
            const referral = referrals.find((item) => item.platform === referralPlatform[platform.id]);
            const accessTone = !result ? "neutral" : result.status === "Allowed" ? "ok" : result.status === "Blocked" ? "error" : "warn";
            const httpTone = primary?.http === "Accessible" ? "ok" : primary?.http === "Unreachable" ? "error" : "neutral";
            return <article className={styles.platformCard} key={platform.id}>
              <header><div className={styles.platformIcon}><Bot size={19} /></div><div className={styles.platformHeading}><h4>{platform.name}</h4><a href={platform.docs} target="_blank" rel="noreferrer">Official docs <ExternalLink size={12} /></a></div></header>
              <div className={styles.badges}><Badge tone={accessTone}>{result?.status ?? "Not Measured"}</Badge><Badge tone={httpTone}>{primary?.http ?? "Not checked"}</Badge></div>
              {result?.crawlerPolicy && <div className={styles.crawlerPolicies}><strong>Documented crawler roles</strong>{result.crawlerPolicy.map((crawler) => <div key={crawler.token}><span>{crawler.token} · {crawler.purpose}</span><a href={crawler.documentationUrl} target="_blank" rel="noreferrer">Docs <ExternalLink size={12} /></a><small>{crawler.note} Verification: {crawler.ipVerification.replaceAll("-", " ")}.</small></div>)}</div>}
              <dl className={styles.facts}>
                <div><dt>Search mechanism</dt><dd>{result?.crawler ?? (platform.id === "gemini" ? "Google Search infrastructure" : "Not separately documented")}</dd></div>
                <div><dt>robots.txt</dt><dd>{primary?.robots ?? "Not checked"}</dd></div>
                <div><dt>Homepage</dt><dd>{primary?.status === null || primary?.status === undefined ? "Not checked" : `HTTP ${primary.status}`}</dd></div>
                <div><dt>Meta robots / X-Robots-Tag</dt><dd>{primary?.metaRobots || primary?.xRobotsTag || "Not detected / not checked"}</dd></div>
                <div><dt>Canonical</dt><dd className={styles.wrap}>{primary?.canonical || "Not detected / not checked"}</dd></div>
                <div><dt>Server-rendered H1/main</dt><dd>{primary ? primary.serverRendered ? "Detected" : "Not detected" : "Not checked"}</dd></div>
                <div><dt>Observed crawler requests</dt><dd>{visits - verified} unverified, {verified} provider-range verified</dd></div>
                <div><dt>Last observed request</dt><dd>{lastVisit ? new Date(lastVisit).toLocaleString() : "Not observed"}</dd></div>
                <div><dt>AI referral visitors / sessions</dt><dd>{referral ? `${referral.visitors} / ${referral.sessions}` : "Not observed in consented analytics"}</dd></div>
                <div><dt>Observed mentions / citations</dt><dd>{mentionCount} / {citationCount}</dd></div>
                <div><dt>Indexing / consumer citation</dt><dd>Not measured by this diagnostic</dd></div>
                <div><dt>Last check</dt><dd>{diagnostic ? new Date(diagnostic.checkedAt).toLocaleString() : "Not checked"}</dd></div>
              </dl>
              <div className={styles.cardActions}><a href={platformUrls[platform.id]} target="_blank" rel="noreferrer">Open platform <ExternalLink size={13} /></a><button type="button" className={styles.secondaryButton} onClick={() => void runDiagnostics()} disabled={running}>{running ? "Checking…" : "Run diagnostic"}</button></div>
              {result?.checks && <details className={styles.checkDetails}><summary>Page-by-page diagnostic checks ({result.checks.length})</summary>{result.checks.map((check) => <div key={`${check.type}-${check.path}`}><strong>{check.type}: {check.path}</strong><span>Robots: {check.robots} · HTTP: {check.http} {check.status ? `(status ${check.status})` : ""}</span><span>Meta robots: {check.metaRobots || "not detected"} · X-Robots-Tag: {check.xRobotsTag || "not present"}</span><span>Canonical: {check.canonical || "not detected"} · SSR content: {check.serverRendered ? "detected" : "not detected"}</span></div>)}</details>}
              <p className={styles.smallNote}>{result?.diagnosticMode || "Run a diagnostic to test technical accessibility. No result is inferred."}</p>
            </article>;
          })}
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Observed data only</span><h3>Activity and referral monitoring</h3></div><span className={styles.subtle}>Range: {range === "today" ? "today" : range === "custom" ? `${customFrom || "?"} to ${customTo || "?"}` : `last ${range} days`}</span></div>
        <div className={styles.analyticsGrid}>
          <article className={styles.subPanel}><h4><Activity size={17} /> Crawler requests by platform</h4>{activities.length ? <ul className={styles.barList}>{Object.entries(activities.reduce<Record<string, number>>((map, row) => { map[row.platform] = (map[row.platform] ?? 0) + row.visits; return map; }, {})).map(([platform, value]) => <li key={platform}><span>{platform}</span><div className={styles.barTrack}><i style={{ width: `${Math.max(4, value / Math.max(1, totalActivity) * 100)}%` }} /></div><strong>{value}</strong></li>)}</ul> : <p className={styles.empty}>No access-log observations for this range. Configure a trusted log exporter to POST batches to the signed ingestion endpoint.</p>}</article>
          <article className={styles.subPanel}><h4><Activity size={17} /> Crawler visits over time</h4>{dailyActivity.length ? <ul className={styles.barList}>{dailyActivity.map(([day, value]) => <li key={day}><span>{day}</span><div className={styles.barTrack}><i style={{ width: `${Math.max(4, value / maxDailyActivity * 100)}%` }} /></div><strong>{value}</strong></li>)}</ul> : <p className={styles.empty}>No verified or unverified access-log observations are recorded for this range.</p>}</article>
          <article className={styles.subPanel}><h4><Globe size={17} /> AI referral sessions</h4>{referrals.length ? <ul className={styles.barList}>{referrals.map((item) => <li key={item.platform}><span>{item.platform}</span><div className={styles.barTrack}><i style={{ width: `${Math.max(4, item.sessions / latestReferral * 100)}%` }} /></div><strong>{item.sessions}</strong></li>)}</ul> : <p className={styles.empty}>No identifiable AI-referrer sessions were found in consented first-party analytics for this range. Direct traffic is not classified as AI traffic.</p>}</article>
          <article className={styles.subPanel}><h4><Search size={17} /> Most observed crawler paths</h4>{topCrawled.length ? <ul className={styles.pathList}>{topCrawled.map(([path, count]) => <li key={path}><code>{path}</code><strong>{count}</strong></li>)}</ul> : <p className={styles.empty}>No crawler request paths have been ingested.</p>}</article>
          <article className={styles.subPanel}><h4><CheckCircle2 size={17} /> Citation observations</h4><p>{totalMentions} brand mentions and {totalCitations} SamaChitta URL citations recorded for the selected range.</p><p className={styles.smallNote}>A manually recorded consumer-product result is labeled manual. A general LLM API answer is not accepted as consumer search evidence.</p></article>
          <article className={styles.subPanel}><h4><Search size={17} /> Observed citation trend</h4>{dailyCitations.length ? <ul className={styles.barList}>{dailyCitations.map(([day, value]) => <li key={day}><span>{day}</span><div className={styles.barTrack}><i style={{ width: `${Math.max(4, value / maxDailyCitations * 100)}%` }} /></div><strong>{value}</strong></li>)}</ul> : <p className={styles.empty}>No manual consumer-platform checks have been recorded for this range.</p>}</article>
        </div>
        <p className={styles.smallNote}>{data?.referrals.note} Unverified request sightings are never called verified crawler visits.</p>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Server-authorized provider APIs</span><h3>Search and analytics performance</h3></div></div>
        <div className={styles.providerGrid}>
          <article className={styles.subPanel}>
            <header className={styles.providerHeader}><h4>Google Search Console</h4><Badge tone={data?.authorizedSearchData.searchConsole.status === "connected" ? "ok" : data?.authorizedSearchData.searchConsole.status === "error" ? "error" : "neutral"}>{data?.authorizedSearchData.searchConsole.status ?? "Not checked"}</Badge></header>
            <p className={styles.smallNote}>{data?.authorizedSearchData.searchConsole.note ?? "Checking authorized data…"}</p>
            {data?.authorizedSearchData.searchConsole.data ? <>
              <div className={styles.metrics}><CardMetric label="Clicks · 28-day API window" value={data.authorizedSearchData.searchConsole.data.clicks} /><CardMetric label="Impressions" value={data.authorizedSearchData.searchConsole.data.impressions} /><CardMetric label="Average CTR" value={data.authorizedSearchData.searchConsole.data.ctr === null ? "Unavailable" : `${(data.authorizedSearchData.searchConsole.data.ctr * 100).toFixed(2)}%`} /><CardMetric label="Average position" value={data.authorizedSearchData.searchConsole.data.averagePosition?.toFixed(1) ?? "Unavailable"} /></div>
              <h5 className={styles.listHeading}>Top queries returned by Search Console</h5><ul className={styles.dataList}>{data.authorizedSearchData.searchConsole.data.topQueries.slice(0, 10).map((item) => <li key={item.query}><span>{item.query}</span><strong>{item.clicks} clicks / {item.impressions} impressions</strong></li>)}</ul>
              <h5 className={styles.listHeading}>Top landing pages</h5><ul className={styles.dataList}>{data.authorizedSearchData.searchConsole.data.topPages.slice(0, 10).map((item) => <li key={item.page}><code>{item.page}</code><strong>{item.clicks} clicks / {item.impressions} impressions</strong></li>)}</ul>
            </> : <p className={styles.empty}>Search Console data is unavailable until an authorized property and matching OAuth permissions are configured. This section does not claim separate AI Overview metrics.</p>}
          </article>
          <article className={styles.subPanel}>
            <header className={styles.providerHeader}><h4>Google Analytics Data API</h4><Badge tone={data?.authorizedSearchData.analytics.status === "connected" ? "ok" : data?.authorizedSearchData.analytics.status === "error" ? "error" : "neutral"}>{data?.authorizedSearchData.analytics.status ?? "Not checked"}</Badge></header>
            <p className={styles.smallNote}>{data?.authorizedSearchData.analytics.note ?? "Checking authorized data…"}</p>
            {data?.authorizedSearchData.analytics.data ? <>
              <div className={styles.metrics}><CardMetric label="Active users · 30 days through yesterday" value={data.authorizedSearchData.analytics.data.activeUsers} /><CardMetric label="Sessions" value={data.authorizedSearchData.analytics.data.sessions} /><CardMetric label="Engaged sessions" value={data.authorizedSearchData.analytics.data.engagedSessions} /><CardMetric label="Total property revenue" value={data.authorizedSearchData.analytics.data.currencyCode === "unavailable" ? data.authorizedSearchData.analytics.data.totalRevenue : data.authorizedSearchData.analytics.data.totalRevenue.toLocaleString(undefined, { style: "currency", currency: data.authorizedSearchData.analytics.data.currencyCode })} /></div>
              <div className={styles.metrics}><CardMetric label="AI referral sessions" value={data.authorizedSearchData.analytics.data.aiReferralSessions} /><CardMetric label="AI referral users" value={data.authorizedSearchData.analytics.data.aiReferralUsers} /></div>
              <h5 className={styles.listHeading}>AI referral landing pages</h5><ul className={styles.dataList}>{data.authorizedSearchData.analytics.data.aiLandingPages.slice(0, 10).map((item) => <li key={item.page}><code>{item.page}</code><strong>{item.sessions} sessions / {item.activeUsers} users</strong></li>)}</ul>
            </> : <p className={styles.empty}>GA4 Data API reports are unavailable until a numeric GA4_PROPERTY_ID and authorized Analytics scope are configured. Property revenue is not AI-attributed revenue.</p>}
          </article>
        </div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Manual consumer-product observations</span><h3>AI visibility queries</h3></div><span className={styles.subtle}>No citations are generated or assumed</span></div>
        <div className={styles.queryLayout}>
          <article className={styles.subPanel}>
            <h4>Maintain monitored queries</h4>
            <form className={styles.addQuery} onSubmit={(event) => void addQuery(event)}><input value={newQuery} onChange={(event) => setNewQuery(event.target.value)} maxLength={300} placeholder="Add an AI search query" aria-label="New AI search query" /><button className={styles.secondaryButton} type="submit"><Plus size={15} />Add</button></form>
            <ul className={styles.queryList}>{queries.map((query) => <li key={query.id}><span>{query.query}</span><button type="button" aria-label={`Disable query ${query.query}`} onClick={() => void removeQuery(query.id)}><Trash2 size={15} /></button></li>)}</ul>
          </article>
          <article className={styles.subPanel}>
            <h4>Record a manual check</h4>
            <form className={styles.citationForm} onSubmit={(event) => void saveCitation(event)}>
              <label>Query<select required value={form.queryId} onChange={(event) => setForm({ ...form, queryId: event.target.value })}>{queries.map((query) => <option key={query.id} value={query.id}>{query.query}</option>)}</select></label>
              <label>Consumer platform<select value={form.platform} onChange={(event) => setForm({ ...form, platform: event.target.value })}>{PLATFORMS.map((platform) => <option key={platform} value={platform}>{platform}</option>)}</select></label>
              <label>Interface / model (optional)<input maxLength={200} value={form.modelInterface} onChange={(event) => setForm({ ...form, modelInterface: event.target.value })} placeholder="e.g. Search mode, app/web UI" /></label>
              <label>Location (optional)<input maxLength={120} value={form.searchLocation} onChange={(event) => setForm({ ...form, searchLocation: event.target.value })} placeholder="Country or region" /></label>
              <div className={styles.checkFields}><label><input type="checkbox" checked={form.brandMentioned} onChange={(event) => setForm({ ...form, brandMentioned: event.target.checked })} />Brand mentioned</label><label><input type="checkbox" checked={form.siteCited} onChange={(event) => setForm({ ...form, siteCited: event.target.checked })} />SamaChitta URL cited</label></div>
              {form.siteCited && <label>Cited URL<input type="url" required value={form.citedUrl} onChange={(event) => setForm({ ...form, citedUrl: event.target.value })} placeholder="https://www.samachitta.com/..." /></label>}
              <label>Evidence / observation notes<textarea required minLength={12} maxLength={4000} value={form.evidence} onChange={(event) => setForm({ ...form, evidence: event.target.value })} placeholder="Record what was observed and the check context; avoid private user data." /></label>
              <button type="submit" className={styles.primaryButton} disabled={!queries.length}>Save manual observation</button>
            </form>
          </article>
        </div>
        <div className={styles.observationList}>{citationRows.slice(0, 20).map((item) => <article key={item.id}><header><strong>{item.platform}</strong><time>{new Date(item.observedAt).toLocaleString()}</time><Badge>{item.method === "MANUAL_CONSUMER_OBSERVATION" ? "Manual consumer check" : "API test"}</Badge></header><p><strong>Query:</strong> {item.query}</p><p><strong>Brand mention:</strong> {item.brandMentioned ? "Yes" : "No"} · <strong>Site cited:</strong> {item.siteCited ? "Yes" : "No"}</p>{item.citedUrl && <a href={item.citedUrl} target="_blank" rel="noreferrer">{item.citedUrl} <ExternalLink size={13} /></a>}<p className={styles.evidence}>{item.evidence}</p></article>)}</div>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Public helper resources</span><h3>Robots, sitemap and LLM reference files</h3></div></div>
        <div className={styles.metrics}>
          <CardMetric label="robots.txt" value={data?.siteDiagnostic?.results.robots.available ? `HTTP ${data.siteDiagnostic.results.robots.status}` : "Unavailable / not checked"} />
          <CardMetric label="Model-training crawlers" value={data?.siteDiagnostic ? data.siteDiagnostic.results.trainingCrawlersAllowed ? "Allowed by configuration" : "Blocked by configuration" : "Not checked"} note="Separate from search crawlers and fetchers" />
          <CardMetric label="Sitemap index" value={data?.siteDiagnostic?.results.sitemap.xmlValid ? `Valid index · ${data.siteDiagnostic.results.sitemap.childFiles} child files` : data?.siteDiagnostic?.results.sitemap.available ? "Responded · XML index not validated" : "Unavailable / not checked"} />
          <CardMetric label="llms.txt" value={data?.siteDiagnostic?.results.llmsTxt.index.available ? `${data.siteDiagnostic.results.llmsTxt.index.bytes} bytes` : "Unavailable / not checked"} note={data?.siteDiagnostic?.results.llmsTxt.index.lastModified ? `Last-Modified: ${data.siteDiagnostic.results.llmsTxt.index.lastModified}` : "Generated date header unavailable"} />
        </div>
        {data?.siteDiagnostic && <div className={styles.robotsRules}><h4>Relevant robots.txt directives</h4>{data.siteDiagnostic.results.robots.rules.map((rule, index) => <code key={`${rule}-${index}`}>{rule}</code>)}</div>}
        <div className={styles.fileGrid}>
          <FileCard name="robots.txt" path="/robots.txt" status={publicStatus?.publicChecks.robots.available ? `HTTP ${publicStatus.publicChecks.robots.status}` : "Unavailable / not checked"} />
          <FileCard name="sitemap.xml" path="/sitemap.xml" status={publicStatus?.publicChecks.sitemap.available ? `HTTP ${publicStatus.publicChecks.sitemap.status}` : "Unavailable / not checked"} />
          <FileCard name="llms.txt" path="/llms.txt" status={fileStatus(data?.siteDiagnostic?.results.llmsTxt.index)} />
          <FileCard name="llms-full.txt" path="/llms-full.txt" status={fileStatus(data?.siteDiagnostic?.results.llmsTxt.full)} />
          <FileCard name="llms.full.txt" path="/llms.full.txt" status={fileStatus(data?.siteDiagnostic?.results.llmsTxt.alternate)} />
        </div>
        <p className={styles.smallNote}>LLM reference files are generated from currently published public content and are supplementary—not a guarantee of search ranking, retrieval, recommendation or citation.</p>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Change notification is not index confirmation</span><h3>IndexNow</h3></div></div>
        <div className={styles.metrics}>
          <CardMetric label="Configuration" value={data?.indexNow.enabled ? "Enabled" : data?.indexNow.configured ? "Disabled" : "Not configured"} />
          <CardMetric label="Latest submission" value={data?.indexNow.lastSubmittedAt ? new Date(data.indexNow.lastSubmittedAt).toLocaleString() : "None recorded"} />
          <CardMetric label="Recent response codes" value={data?.indexNow.submissionsByStatus.map((item) => `${item.statusCode ?? "Error"}: ${item.count}`).join(" · ") || "None"} />
        </div>
        <p className={styles.smallNote}>{data?.indexNow.note} The API key remains server-side except for its required public key-verification file.</p>
      </section>

      <section className={styles.section}>
        <div className={styles.sectionTitle}><div><span className={styles.kicker}>Crawl logs are distinct from client analytics</span><h3>Observed request log sample</h3></div><span className={styles.subtle}>{activities.length} hourly path/token buckets</span></div>
        {activities.length ? <div className={styles.logTable}><div className={styles.logHeader}><span>Platform / token</span><span>Identity status</span><span>Path</span><span>HTTP</span><span>Count</span><span>Last observed</span></div>{activities.slice(0, 60).map((activity, index) => <div className={styles.logRow} key={`${activity.platform}-${activity.crawlerToken}-${activity.path}-${activity.lastObservedAt}-${index}`}><span>{activity.platform} · {activity.crawlerToken}</span><Badge tone={activity.identityStatus === "VERIFIED_PUBLISHED_IP_RANGE" ? "ok" : "warn"}>{activity.identityStatus}</Badge><code>{activity.path}</code><span>{activity.status ?? "N/A"}</span><strong>{activity.visits}</strong><time>{new Date(activity.lastObservedAt).toLocaleString()}</time></div>)}</div> : <p className={styles.empty}>No access-log events collected yet. Next.js Proxy runs before the final response status and is not used for slow database logging. Configure a trusted hosting/CDN log exporter to POST batches to <code>/api/admin/seo/ai-search/log-ingest</code> with the server-side bearer secret, crawler token, path, status, timestamp, response time and trusted source IP. Do not send client-provided forwarding headers as authoritative IP evidence.</p>}
      </section>

      <section className={styles.disclosures}>
        <h3>How to interpret this dashboard</h3>
        <p><ShieldCheck size={16} /> A simulated User-Agent test only shows HTTP and robots policy behavior. It never proves a real crawler visit or search indexing.</p>
        <p><CircleAlert size={16} /> Verified activity needs a trusted hosting/CDN access-log exporter, an observed client IP, and current provider-published range verification. Do not pass client-supplied forwarding headers as authoritative source IP.</p>
        <p><FileText size={16} /> Search Console and Bing API credentials remain server-side. This dashboard does not invent AI Overview metrics or consumer-product citations.</p>
      </section>
    </div>
  );
}

function fileStatus(file?: FileCheck) {
  if (!file?.available) return "Unavailable / not checked";
  return `HTTP ${file.status} · ${file.contentType || "content type unavailable"} · ${file.bytes} bytes · Last-Modified: ${file.lastModified ?? "unavailable"}`;
}

function FileCard({ name, path, status }: { name: string; path: string; status: string }) {
  const [preview, setPreview] = useState("");
  const [loadingPreview, setLoadingPreview] = useState(false);
  const previewFile = async () => {
    setLoadingPreview(true);
    try {
      const response = await fetch(path, { cache: "no-store" });
      setPreview((await response.text()).slice(0, 8000));
    } catch {
      setPreview("Could not retrieve this file from the current origin.");
    } finally {
      setLoadingPreview(false);
    }
  };
  return <article className={styles.fileCard}><div><strong>{name}</strong><small>{status}</small></div><div><a href={path} target="_blank" rel="noreferrer">Open <ExternalLink size={13} /></a><button type="button" onClick={() => void previewFile()}>{loadingPreview ? "Loading…" : preview ? "Refresh preview" : "Preview"}</button></div>{preview && <pre>{preview}</pre>}</article>;
}
