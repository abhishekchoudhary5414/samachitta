import { google } from "googleapis";
import { getGoogleOAuthClient } from "../auth";
import { googleConfig } from "../config";

const metadataCache = new Map<string, { expiresAt: number; data: unknown }>();

export function getGa4PropertyName() {
  const propertyId = googleConfig().ga4PropertyId.trim();
  if (!/^\d+$/.test(propertyId)) throw new Error("GA4_PROPERTY_ID is missing or invalid.");
  return `properties/${propertyId}`;
}

export async function getGa4Metadata() {
  const property = getGa4PropertyName();
  const cached = metadataCache.get(property);
  if (cached && cached.expiresAt > Date.now()) return cached.data;
  const auth = await getGoogleOAuthClient();
  const analytics = google.analyticsdata({ version: "v1beta", auth });
  const response = await analytics.properties.getMetadata({ name: `${property}/metadata` });
  const data = response.data;
  metadataCache.set(property, { data, expiresAt: Date.now() + 30 * 60_000 });
  return data;
}

export async function validateGa4Fields(metricNames: string[], dimensionNames: string[] = []) {
  const metadata = await getGa4Metadata() as { metrics?: Array<{ apiName?: string }>; dimensions?: Array<{ apiName?: string }> };
  const availableMetrics = new Set((metadata.metrics || []).map((item) => item.apiName).filter(Boolean) as string[]);
  const availableDimensions = new Set((metadata.dimensions || []).map((item) => item.apiName).filter(Boolean) as string[]);
  return {
    valid: metricNames.every((name) => availableMetrics.has(name)) && dimensionNames.every((name) => availableDimensions.has(name)),
    unavailableMetrics: metricNames.filter((name) => !availableMetrics.has(name)),
    unavailableDimensions: dimensionNames.filter((name) => !availableDimensions.has(name)),
  };
}
