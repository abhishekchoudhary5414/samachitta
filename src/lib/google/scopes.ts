export const GOOGLE_REPORTING_SCOPES = {
  searchConsole: "https://www.googleapis.com/auth/webmasters.readonly",
  analytics: "https://www.googleapis.com/auth/analytics.readonly",
  tagManager: "https://www.googleapis.com/auth/tagmanager.readonly",
} as const;

export const GOOGLE_REPORTING_SCOPE_LIST = Object.values(GOOGLE_REPORTING_SCOPES);
