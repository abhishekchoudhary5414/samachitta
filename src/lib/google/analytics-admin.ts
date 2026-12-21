import { google } from "googleapis";
import { getGoogleOAuthClient } from "./auth";
import { googleConfig } from "./config";

export async function getAnalyticsAdminOverview() {
  const auth = await getGoogleOAuthClient();
  const analytics = google.analyticsadmin({ version: "v1beta", auth });
  const accountsResponse = await analytics.accounts.list({ pageSize: 200 });
  const accounts = accountsResponse.data.accounts || [];
  const propertyId = googleConfig().ga4PropertyId;
  let property = null;
  let streams: any[] = [];
  let keyEvents: any[] = [];
  let customDimensions: any[] = [];
  let customMetrics: any[] = [];
  if (propertyId) {
    const propertyName = `properties/${propertyId}`;
    try {
      const propertyResponse = await analytics.properties.get({ name: propertyName });
      property = propertyResponse.data;
    } catch {
      property = null;
    }
    if (property) {
      const [streamResponse, eventResponse, dimensionResponse, metricResponse] = await Promise.all([
        analytics.properties.dataStreams.list({ parent: propertyName, pageSize: 200 }).catch(() => ({ data: { dataStreams: [] } })),
        analytics.properties.keyEvents.list({ parent: propertyName, pageSize: 200 }).catch(() => ({ data: { keyEvents: [] } })),
        analytics.properties.customDimensions.list({ parent: propertyName, pageSize: 200 }).catch(() => ({ data: { customDimensions: [] } })),
        analytics.properties.customMetrics.list({ parent: propertyName, pageSize: 200 }).catch(() => ({ data: { customMetrics: [] } })),
      ]);
      streams = streamResponse.data.dataStreams || [];
      keyEvents = eventResponse.data.keyEvents || [];
      customDimensions = dimensionResponse.data.customDimensions || [];
      customMetrics = metricResponse.data.customMetrics || [];
    }
  }
  return { accounts, property, streams, keyEvents, customDimensions, customMetrics };
}
