export type MetricFormat = "integer" | "decimal" | "percentage" | "seconds" | "currency";

export type Ga4MetricConfig = {
  apiName: string;
  label: string;
  description: string;
  format: MetricFormat;
  categories: Array<"overview" | "realtime" | "acquisition" | "engagement" | "audience" | "pages" | "ecommerce" | "events" | "organic">;
};

export const GA4_METRIC_REGISTRY: Record<string, Ga4MetricConfig> = {
  activeUsers: { apiName: "activeUsers", label: "Active users", description: "Distinct users active during the reporting period.", format: "integer", categories: ["overview", "audience", "acquisition", "pages"] },
  newUsers: { apiName: "newUsers", label: "New users", description: "Users who initiated their first session.", format: "integer", categories: ["overview", "audience"] },
  totalUsers: { apiName: "totalUsers", label: "Total users", description: "Distinct users in the selected report.", format: "integer", categories: ["overview", "audience"] },
  sessions: { apiName: "sessions", label: "Sessions", description: "Sessions initiated by users.", format: "integer", categories: ["overview", "acquisition", "engagement", "pages"] },
  engagedSessions: { apiName: "engagedSessions", label: "Engaged sessions", description: "Sessions lasting more than ten seconds, with a conversion event, or with two or more page views.", format: "integer", categories: ["overview", "acquisition", "engagement"] },
  screenPageViews: { apiName: "screenPageViews", label: "Page views", description: "Views of app or web pages.", format: "integer", categories: ["overview", "pages"] },
  engagementRate: { apiName: "engagementRate", label: "Engagement rate", description: "Engaged sessions divided by sessions.", format: "percentage", categories: ["overview", "engagement"] },
  bounceRate: { apiName: "bounceRate", label: "Bounce rate", description: "Unengaged sessions divided by sessions.", format: "percentage", categories: ["overview", "engagement"] },
  averageSessionDuration: { apiName: "averageSessionDuration", label: "Average session duration", description: "Average duration of a session.", format: "seconds", categories: ["overview", "engagement"] },
  userEngagementDuration: { apiName: "userEngagementDuration", label: "User engagement duration", description: "Native total time users had the app or website in the foreground.", format: "seconds", categories: ["pages", "engagement"] },
  keyEvents: { apiName: "keyEvents", label: "Key events", description: "Previously configured conversions or key events.", format: "integer", categories: ["overview", "ecommerce", "events"] },
  ecommercePurchases: { apiName: "ecommercePurchases", label: "Purchases", description: "Ecommerce purchase events.", format: "integer", categories: ["overview", "ecommerce"] },
  totalRevenue: { apiName: "totalRevenue", label: "Revenue", description: "Revenue associated with ecommerce events.", format: "currency", categories: ["overview", "ecommerce"] },
  eventCount: { apiName: "eventCount", label: "Event count", description: "Number of occurrence for an event.", format: "integer", categories: ["realtime", "events"] },
};

export function ga4Metric(apiName: keyof typeof GA4_METRIC_REGISTRY) {
  return { name: GA4_METRIC_REGISTRY[apiName].apiName };
}
