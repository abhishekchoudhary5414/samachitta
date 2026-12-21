"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, ExternalLink, RefreshCw, Search } from "lucide-react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./GoogleReporting.module.css";

type StatusData = { status: string; configured: boolean; authenticated: boolean; checkedAt: string | null; message: string; portalUrl: string };
type Report = { property: string; dateRange: { startDate: string; endDate: string }; metrics: { clicks: number; impressions: number; ctr: number; position: number }; queries: Array<{ name?: string; clicks?: number; impressions?: number; ctr?: number; position?: number }>; pages: Array<{ name?: string; clicks?: number; impressions?: number; ctr?: number; position?: number }>; countries: Array<{ name?: string; clicks?: number; impressions?: number }>; devices: Array<{ name?: string; clicks?: number; impressions?: number }>; trend: Array<{ date?: string; clicks?: number; impressions?: number; ctr?: number; position?: number }> };

const TABS = ["Overview","Performance","Search Queries","Pages","Countries","Devices","Search Appearance","City SEO","Course SEO","Search Intent SEO","URL Inspection","Indexing Monitor","Sitemaps","Reports","Settings"];

export default function SearchConsoleDashboard() {
  const [active, setActive] = useState("Overview");
  const [range, setRange] = useState("30");
  const [status, setStatus] = useState<StatusData | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const [inspection, setInspection] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [statusResponse, reportResponse] = await Promise.all([
        fetch("/api/admin/search-console/status", { cache: "no-store" }),
        fetch(`/api/admin/search-console/overview?range=${range}`, { cache: "no-store" }),
      ]);
      const [statusJson, reportJson] = await Promise.all([statusResponse.json(), reportResponse.json()]);
      setStatus(statusJson);
      if (reportResponse.ok) setReport(reportJson); else setError(reportJson.error || "Search Console report unavailable.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Search Console report unavailable."); }
    finally { setLoading(false); }
  }, [range]);

  useEffect(() => { const id = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(id); }, [load]);

  const inspect = async () => {
    setError(""); setInspection(null);
    if (!/^https:\/\/www\.samachitta\.com\//.test(url)) { setError("Enter a public https://www.samachitta.com URL."); return; }
    const response = await fetch("/api/admin/search-console/inspection", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const result = await response.json();
    if (!response.ok) setError(result.error || "URL inspection failed."); else setInspection(result.result);
  };

  const exportCsv = () => {
    if (!report) return;
    const rows = [["query","clicks","impressions","ctr","position"], ...report.queries.map((r) => [r.name || "", r.clicks || 0, r.impressions || 0, r.ctr || 0, r.position || 0])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"','""')}"`).join(",")).join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); link.download = "search-console-query-report.csv"; link.click(); URL.revokeObjectURL(link.href);
  };

  const metrics = report?.metrics;
  const connected = status?.status === "Connected";
  return <section className={styles.shell}>
    <header className={styles.header}><div><h2>Google Search Console</h2><p>Authorized organic search performance, indexing evidence and sitemap monitoring.</p></div><div className={styles.actions}><select className={styles.select} value={range} onChange={(e) => setRange(e.target.value)} aria-label="Date range"><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="28">Last 28 days</option><option value="90">Last 90 days</option></select><button className={styles.button} type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={16} />{loading ? "Refreshing" : "Refresh"}</button></div></header>
    {status && <div className={styles.status}>{connected ? <CheckCircle2 className={styles.connected} size={20} /> : <CircleAlert className={styles.warning} size={20} />}<div className={styles.statusText}><strong>{status.status}</strong><span>{status.message}</span></div><a className={styles.link} href={status.portalUrl} target="_blank" rel="noreferrer">Open Search Console <ExternalLink size={13} /></a></div>}
    {error && <p className={styles.alert} role="alert">{error}</p>}
    <nav className={styles.tabs} aria-label="Search Console reports">{TABS.map((tab) => <button key={tab} type="button" className={`${styles.tab} ${active === tab ? styles.tabActive : ""}`} onClick={() => setActive(tab)} aria-current={active === tab ? "page" : undefined}>{tab}</button>)}</nav>
    {loading && !report ? <div className={styles.loading}>Loading authorized Search Console data…</div> : !report ? <div className={styles.empty}>No Search Console report is available. Check configuration and permissions.</div> : <>
      {active === "Overview" && <>
        <div className={styles.grid}><article className={styles.card}><span>Clicks</span><strong>{metrics?.clicks.toLocaleString()}</strong><small>{report.dateRange.startDate} to {report.dateRange.endDate}</small></article><article className={styles.card}><span>Impressions</span><strong>{metrics?.impressions.toLocaleString()}</strong><small>Search Console data</small></article><article className={styles.card}><span>Average CTR</span><strong>{((metrics?.ctr || 0) * 100).toFixed(2)}%</strong><small>Clicks divided by impressions</small></article><article className={styles.card}><span>Average position</span><strong>{(metrics?.position || 0).toFixed(1)}</strong><small>Reported average</small></article></div>
        <div className={styles.chartGrid}><article className={styles.panel}><div className={styles.panelHeader}><h3>Daily search performance</h3></div><ResponsiveContainer width="100%" height={300}><AreaChart data={report.trend}><CartesianGrid stroke="var(--border)" /><XAxis dataKey="date" /><YAxis /><Tooltip /><Area type="monotone" dataKey="clicks" stroke="var(--primary)" fill="var(--primary-soft)" /><Area type="monotone" dataKey="impressions" stroke="var(--secondary)" fill="transparent" /></AreaChart></ResponsiveContainer></article><article className={styles.panel}><div className={styles.panelHeader}><h3>Devices</h3></div>{report.devices.length ? <ResponsiveContainer width="100%" height={300}><LineChart data={report.devices}><CartesianGrid stroke="var(--border)" /><XAxis dataKey="name" /><YAxis /><Tooltip /><Line type="monotone" dataKey="clicks" stroke="var(--primary)" /></LineChart></ResponsiveContainer> : <div className={styles.empty}>No device data</div>}</article></div>
        <div className={styles.twoCols}><Table title="Top search queries" rows={report.queries} columns={["name","clicks","impressions","ctr","position"]} /><Table title="Top pages" rows={report.pages} columns={["name","clicks","impressions","ctr","position"]} /></div>
      </>}
      {active === "URL Inspection" && <article className={styles.panel}><div className={styles.panelHeader}><h3>Inspect a public URL</h3></div><div className={styles.searchRow}><input className={styles.search} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.samachitta.com/courses/…" /><button className={styles.button} type="button" onClick={() => void inspect()}><Search size={16}/>Inspect</button></div>{inspection ? <pre>{JSON.stringify(inspection, null, 2)}</pre> : <p className={styles.alert}>Inspection requests are read-only, rate-limited and should be used selectively.</p>}</article>}
      {active === "Reports" && <article className={styles.panel}><div className={styles.panelHeader}><h3>Search query report</h3><button className={styles.button} type="button" onClick={exportCsv}>Export CSV</button></div><Table title="" rows={report.queries} columns={["name","clicks","impressions","ctr","position"]} /></article>}
      {!["Overview","URL Inspection","Reports"].includes(active) && <article className={styles.panel}><div className={styles.panelHeader}><h3>{active}</h3></div><p className={styles.alert}>This view uses Search Console’s authorized reporting dimensions. No indexed-page count or ranking guarantee is inferred when data is empty.</p>{active === "Sitemaps" ? <a className={styles.link} href="https://search.google.com/search-console/sitemaps" target="_blank" rel="noreferrer">Open official sitemap report <ExternalLink size={13}/></a> : null}</article>}
    </>}
  </section>;
}

function Table({ title, rows, columns }: { title: string; rows: Array<Record<string, unknown>>; columns: string[] }) {
  return <article className={styles.panel}><div className={styles.panelHeader}><h3>{title}</h3></div>{rows.length ? <div className={styles.tableWrap}><table className={styles.table}><thead><tr>{columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{rows.slice(0,25).map((row, index) => <tr key={index}>{columns.map((column) => <td key={column}>{formatValue(column, row[column])}</td>)}</tr>)}</tbody></table></div> : <div className={styles.empty}>No rows returned.</div>}</article>;
}

function formatValue(column: string, value: unknown) {
  if (typeof value !== "number") return String(value || "—");
  if (column === "ctr") return `${(value * 100).toFixed(2)}%`;
  if (column === "position") return value.toFixed(1);
  return value.toLocaleString();
}
