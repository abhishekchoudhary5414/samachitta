import { google } from "googleapis";
import { getGoogleOAuthClient } from "./auth";
import { googleConfig } from "./config";

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function resolveSearchConsoleRange(range = "30") {
  const end = new Date();
  end.setUTCDate(end.getUTCDate() - 3);
  const start = new Date(end);
  const days = range === "7" ? 7 : range === "28" ? 28 : range === "90" ? 90 : 30;
  start.setUTCDate(start.getUTCDate() - (days - 1));
  return { startDate: formatDate(start), endDate: formatDate(end) };
}

export async function searchConsoleStatus() {
  const auth = await getGoogleOAuthClient();
  const webmasters = google.webmasters({ version: "v3", auth });
  const result = await webmasters.sites.list();
  const property = googleConfig().searchConsoleProperty;
  const match = (result.data.siteEntry || []).some((site) => site.siteUrl === property);
  return { authenticated: true, property, accessibleProperties: result.data.siteEntry || [], propertyAccessible: match };
}

export async function getSearchConsoleReport(range = "30") {
  const auth = await getGoogleOAuthClient();
  const webmasters = google.webmasters({ version: "v3", auth });
  const property = googleConfig().searchConsoleProperty;
  if (!property) throw new Error("GOOGLE_SEARCH_CONSOLE_PROPERTY is not configured.");
  const dates = resolveSearchConsoleRange(range);
  const base = { startDate: dates.startDate, endDate: dates.endDate, dataState: "all" as const };
  const [totals, queries, pages, countries, devices, datesReport] = await Promise.all([
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, rowLimit: 1 } }),
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, dimensions: ["query"], rowLimit: 25 } }),
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, dimensions: ["page"], rowLimit: 25 } }),
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, dimensions: ["country"], rowLimit: 25 } }),
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, dimensions: ["device"], rowLimit: 25 } }),
    webmasters.searchanalytics.query({ siteUrl: property, requestBody: { ...base, dimensions: ["date"], rowLimit: 100 } }),
  ]);
  const totalRow = totals.data.rows?.[0];
  const sum = (rows: typeof totals.data.rows) => (rows || []).reduce((acc, row) => acc + (row.clicks || 0), 0);
  const sumImpressions = (rows: typeof totals.data.rows) => (rows || []).reduce((acc, row) => acc + (row.impressions || 0), 0);
  const queryRows = queries.data.rows || [];
  const pageRows = pages.data.rows || [];
  const countryRows = countries.data.rows || [];
  const deviceRows = devices.data.rows || [];
  const trendRows = datesReport.data.rows || [];
  const clicks = totalRow ? totalRow.clicks || 0 : sum(totals.data.rows);
  const impressions = totalRow ? totalRow.impressions || 0 : sumImpressions(totals.data.rows);
  return {
    property,
    dateRange: dates,
    metrics: {
      clicks,
      impressions,
      ctr: impressions ? clicks / impressions : 0,
      position: totalRow?.position ?? 0,
    },
    queries: queryRows.map((row) => ({ name: row.keys?.[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position })),
    pages: pageRows.map((row) => ({ name: row.keys?.[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position })),
    countries: countryRows.map((row) => ({ name: row.keys?.[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position })),
    devices: deviceRows.map((row) => ({ name: row.keys?.[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position })),
    trend: trendRows.map((row) => ({ date: row.keys?.[0], clicks: row.clicks, impressions: row.impressions, ctr: row.ctr, position: row.position })),
  };
}

export async function inspectSearchConsoleUrl(url: string) {
  const auth = await getGoogleOAuthClient();
  const searchConsole = google.searchconsole({ version: "v1", auth });
  const property = googleConfig().searchConsoleProperty;
  if (!property) throw new Error("GOOGLE_SEARCH_CONSOLE_PROPERTY is not configured.");
  const result = await searchConsole.urlInspection.index.inspect({ requestBody: { inspectionUrl: url, siteUrl: property } });
  return result.data.inspectionResult || null;
}

export async function listSearchConsoleSitemaps() {
  const auth = await getGoogleOAuthClient();
  const webmasters = google.webmasters({ version: "v3", auth });
  const property = googleConfig().searchConsoleProperty;
  if (!property) throw new Error("GOOGLE_SEARCH_CONSOLE_PROPERTY is not configured.");
  const result = await webmasters.sitemaps.list({ siteUrl: property });
  return result.data.sitemap || [];
}
