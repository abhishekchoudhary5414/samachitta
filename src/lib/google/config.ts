export type GoogleStatus =
  | "Not Configured"
  | "Configured"
  | "Connected"
  | "Authentication Failed"
  | "Permission Denied"
  | "API Disabled"
  | "Quota Exceeded"
  | "Property Not Found"
  | "Container Not Found"
  | "No Data Available"
  | "Error";

export function googleConfig() {
  return {
    clientId: process.env.GOOGLE_CLIENT_ID?.trim() || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || "",
    refreshToken: process.env.GOOGLE_REFRESH_TOKEN?.trim() || "",
    searchConsoleProperty: process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY?.trim() || "",
    ga4PropertyId: process.env.GA4_PROPERTY_ID?.trim() || "",
    measurementId: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "",
    gtmId: process.env.NEXT_PUBLIC_GTM_ID?.trim() || "",
    gtmAccountId: process.env.GTM_ACCOUNT_ID?.trim() || "",
    gtmContainerId: process.env.GTM_CONTAINER_ID?.trim() || "",
  };
}

export function oauthConfigured() {
  const c = googleConfig();
  return Boolean(c.clientId && c.clientSecret && c.refreshToken);
}
