import { google } from "googleapis";
import { getGoogleOAuthClient } from "./auth";
import { googleConfig } from "./config";
import { ga4Metric } from "./analytics/metrics";
import { ga4Dimension } from "./analytics/dimensions";
import { validateGa4Fields } from "./analytics/client";
import { calculateAverageEngagementTime, calculateAverageEngagementTimePerSession } from "./analytics/derived-metrics";

function reportRows(report: unknown) {
  const response = report as {
    rows?: Array<{
      dimensionValues?: Array<{ value?: string | null }>;
      metricValues?: Array<{ value?: string | null }>;
    }>;
  };
  return (response.rows || []).map((row) => ({
    dimensions: row.dimensionValues?.map((value) => value.value || "") || [],
    metrics: row.metricValues?.map((value) => Number(value.value || 0)) || [],
  }));
}

function fulfilled<T>(result: PromiseSettledResult<T>): T | null {
  return result.status === "fulfilled" ? result.value : null;
}

function ga4CurrencyCode(report: unknown) {
  const response = report as { currencyCode?: string | null };
  return response.currencyCode || null;
}

export async function getGa4Overview(range = "30") {
  const auth = await getGoogleOAuthClient();
  const analytics = google.analyticsdata({ version: "v1beta", auth });
  const propertyId = googleConfig().ga4PropertyId;
  if (!/^\d+$/.test(propertyId)) throw new Error("GA4_PROPERTY_ID is missing or invalid.");
  const property = `properties/${propertyId}`;
  const nativeMetrics = [
    "activeUsers", "newUsers", "totalUsers", "sessions", "engagedSessions",
    "screenPageViews", "engagementRate", "bounceRate", "averageSessionDuration",
    "userEngagementDuration", "keyEvents", "ecommercePurchases", "totalRevenue",
  ];
  const nativeDimensions = ["date", "sessionDefaultChannelGroup", "pagePath", "pageTitle", "country", "deviceCategory"];
  const metadataValidation = await validateGa4Fields(nativeMetrics, nativeDimensions);
  if (!metadataValidation.valid) {
    throw new Error(`GA4 Configuration Error: unavailable fields - metrics: ${metadataValidation.unavailableMetrics.join(", ") || "none"}; dimensions: ${metadataValidation.unavailableDimensions.join(", ") || "none"}`);
  }

  const days = range === "7" ? 7 : range === "28" ? 28 : range === "90" ? 90 : 30;
  const dateRange = { startDate: `${days}daysAgo`, endDate: "yesterday" };
  const results = await Promise.allSettled([
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], metrics: [
      ga4Metric("activeUsers"), ga4Metric("newUsers"), ga4Metric("totalUsers"), ga4Metric("sessions"),
      ga4Metric("engagedSessions"), ga4Metric("screenPageViews"), ga4Metric("engagementRate"),
      ga4Metric("bounceRate"), ga4Metric("averageSessionDuration"), ga4Metric("userEngagementDuration"),
    ] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], metrics: [ga4Metric("keyEvents")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], metrics: [ga4Metric("ecommercePurchases"), ga4Metric("totalRevenue")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], dimensions: [ga4Dimension("date")], metrics: [ga4Metric("activeUsers"), ga4Metric("sessions"), ga4Metric("engagedSessions"), ga4Metric("screenPageViews")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], dimensions: [ga4Dimension("sessionDefaultChannelGroup")], metrics: [ga4Metric("activeUsers"), ga4Metric("sessions"), ga4Metric("engagedSessions")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], dimensions: [ga4Dimension("pagePath"), ga4Dimension("pageTitle")], metrics: [ga4Metric("screenPageViews"), ga4Metric("activeUsers"), ga4Metric("sessions"), ga4Metric("userEngagementDuration")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], dimensions: [ga4Dimension("country")], metrics: [ga4Metric("activeUsers"), ga4Metric("sessions")] } }),
    analytics.properties.runReport({ property, requestBody: { dateRanges: [dateRange], dimensions: [ga4Dimension("deviceCategory")], metrics: [ga4Metric("activeUsers"), ga4Metric("sessions")] } }),
  ]);

  const [summaryResult, keyEventsResult, commerceResult, trendResult, sourcesResult, pagesResult, countriesResult, devicesResult] = results;
  const summary = fulfilled(summaryResult)?.data;
  const keyEvents = fulfilled(keyEventsResult)?.data;
  const commerce = fulfilled(commerceResult)?.data;
  const trend = fulfilled(trendResult)?.data;
  const sources = fulfilled(sourcesResult)?.data;
  const pages = fulfilled(pagesResult)?.data;
  const countries = fulfilled(countriesResult)?.data;
  const devices = fulfilled(devicesResult)?.data;

  const metricValues = summary?.rows?.[0]?.metricValues?.map((value) => Number(value.value || 0)) || [];
  const keyEventValues = keyEvents?.rows?.[0]?.metricValues?.map((value) => Number(value.value || 0)) || [];
  const commerceValues = commerce?.rows?.[0]?.metricValues?.map((value) => Number(value.value || 0)) || [];
  const activeUsers = metricValues[0] || 0;
  const sessions = metricValues[3] || 0;
  const userEngagementDuration = metricValues[9] || 0;

  const pageRows = reportRows(pages || {}).map((row) => {
    const [pageViews, rowActiveUsers, rowSessions, rowDuration] = row.metrics;
    return {
      ...row,
      derived: {
        averageEngagementTime: calculateAverageEngagementTime(rowDuration || 0, rowActiveUsers || 0),
        averageEngagementTimePerSession: calculateAverageEngagementTimePerSession(rowDuration || 0, rowSessions || 0),
      },
      pageViews,
    };
  });

  const reportErrors = results.flatMap((result, index) => {
    if (result.status === "fulfilled") return [];
    const names = ["summary","key events","commerce","trend","acquisition","pages","countries","devices"];
    return [{ report: names[index], message: result.reason instanceof Error ? result.reason.message : "GA4 report request failed." }];
  });

  return {
    propertyId,
    dateRange,
    currencyCode: ga4CurrencyCode(commerce) || ga4CurrencyCode(summary),
    metrics: {
      activeUsers,
      newUsers: metricValues[1] || 0,
      totalUsers: metricValues[2] || 0,
      sessions,
      engagedSessions: metricValues[4] || 0,
      pageViews: metricValues[5] || 0,
      engagementRate: metricValues[6] || 0,
      bounceRate: metricValues[7] || 0,
      averageSessionDuration: metricValues[8] || 0,
      userEngagementDuration,
      averageEngagementTime: calculateAverageEngagementTime(userEngagementDuration, activeUsers),
      averageEngagementTimePerSession: calculateAverageEngagementTimePerSession(userEngagementDuration, sessions),
      keyEvents: keyEventValues[0] || 0,
      purchases: commerceValues[0] || 0,
      revenue: commerceValues[1] || 0,
    },
    trend: reportRows(trend || {}),
    sources: reportRows(sources || {}),
    pages: pageRows,
    countries: reportRows(countries || {}),
    devices: reportRows(devices || {}),
    reportErrors,
  };
}

export async function getGa4Realtime() {
  const auth = await getGoogleOAuthClient();
  const analytics = google.analyticsdata({ version: "v1beta", auth });
  const propertyId = googleConfig().ga4PropertyId;
  if (!/^\d+$/.test(propertyId)) throw new Error("GA4_PROPERTY_ID is missing or invalid.");
  const property = `properties/${propertyId}`;
  const [minuteActivity, countries, devices, events] = await Promise.all([
    analytics.properties.runRealtimeReport({ property, requestBody: { dimensions: [ga4Dimension("minutesAgo")], metrics: [ga4Metric("activeUsers")] } }),
    analytics.properties.runRealtimeReport({ property, requestBody: { dimensions: [ga4Dimension("country")], metrics: [ga4Metric("activeUsers")] } }),
    analytics.properties.runRealtimeReport({ property, requestBody: { dimensions: [ga4Dimension("deviceCategory")], metrics: [ga4Metric("activeUsers")] } }),
    analytics.properties.runRealtimeReport({ property, requestBody: { dimensions: [ga4Dimension("eventName")], metrics: [ga4Metric("eventCount")] } }),
  ]);
  return {
    checkedAt: new Date().toISOString(),
    activeUsers: (minuteActivity.data.rows || []).reduce((sum, row) => sum + Number(row.metricValues?.[0]?.value || 0), 0),
    minuteActivity: reportRows(minuteActivity.data),
    countries: reportRows(countries.data),
    devices: reportRows(devices.data),
    events: reportRows(events.data),
  };
}
