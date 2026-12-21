export type Ga4DimensionConfig = {
  apiName: string;
  label: string;
  realtime: boolean;
};

export const GA4_DIMENSION_REGISTRY: Record<string, Ga4DimensionConfig> = {
  date: { apiName: "date", label: "Date", realtime: false },
  minutesAgo: { apiName: "minutesAgo", label: "Minutes ago", realtime: true },
  sessionDefaultChannelGroup: { apiName: "sessionDefaultChannelGroup", label: "Channel", realtime: false },
  pagePath: { apiName: "pagePath", label: "Page path", realtime: false },
  pageTitle: { apiName: "pageTitle", label: "Page title", realtime: false },
  country: { apiName: "country", label: "Country", realtime: true },
  deviceCategory: { apiName: "deviceCategory", label: "Device category", realtime: true },
  eventName: { apiName: "eventName", label: "Event name", realtime: true },
  landingPage: { apiName: "landingPage", label: "Landing page", realtime: false },
  sessionSource: { apiName: "sessionSource", label: "Session source", realtime: false },
  sessionMedium: { apiName: "sessionMedium", label: "Session medium", realtime: false },
  sessionCampaignName: { apiName: "sessionCampaignName", label: "Campaign", realtime: false },
};

export function ga4Dimension(apiName: keyof typeof GA4_DIMENSION_REGISTRY) {
  return { name: GA4_DIMENSION_REGISTRY[apiName].apiName };
}
