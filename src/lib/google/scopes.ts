export const GOOGLE_REPORTING_SCOPES = {
  searchConsole: "https://www.googleapis.com/auth/webmasters.readonly",
  analytics: "https://www.googleapis.com/auth/analytics.readonly",
  tagManager: "https://www.googleapis.com/auth/tagmanager.readonly",
} as const;

export const GOOGLE_REPORTING_SCOPE_LIST = Object.values(GOOGLE_REPORTING_SCOPES);

export const GOOGLE_OAUTH_SCOPE_REQUIREMENTS = [
  {
    service: "Google Drive",
    scope: "https://www.googleapis.com/auth/drive",
    purpose: "Search, read, upload, and delete site media and manage file permissions.",
    reviewNote:
      "This is broad access. drive.file may be sufficient only after confirming all managed files are app-created or explicitly selected.",
  },
  {
    service: "Google Calendar",
    scope: "https://www.googleapis.com/auth/calendar.events",
    purpose: "Create, update, and cancel booking events and Google Meet invitations.",
  },
  {
    service: "Google Search Console",
    scope: GOOGLE_REPORTING_SCOPES.searchConsole,
    purpose: "Read Search Console property and performance reports in the admin dashboard.",
  },
  {
    service: "Google Analytics",
    scope: GOOGLE_REPORTING_SCOPES.analytics,
    purpose: "Read Analytics reports and property information in the admin dashboard.",
  },
  {
    service: "Google Tag Manager",
    scope: GOOGLE_REPORTING_SCOPES.tagManager,
    purpose: "Read Tag Manager account and container information in the admin dashboard.",
  },
] as const;
