export interface TimezoneOption {
  iana: string;
  label: string;
}

export const COUNTRY_TIMEZONES: Record<string, TimezoneOption[]> = {
  "United States": [
    { iana: "America/New_York", label: "Eastern Time (America/New_York)" },
    { iana: "America/Chicago", label: "Central Time (America/Chicago)" },
    { iana: "America/Denver", label: "Mountain Time (America/Denver)" },
    { iana: "America/Los_Angeles", label: "Pacific Time (America/Los_Angeles)" },
    { iana: "America/Anchorage", label: "Alaska Time (America/Anchorage)" },
    { iana: "Pacific/Honolulu", label: "Hawaii Time (Pacific/Honolulu)" },
  ],
  India: [
    { iana: "Asia/Kolkata", label: "Indian Standard Time (Asia/Kolkata)" },
  ],
  "United Kingdom": [
    { iana: "Europe/London", label: "Greenwich / British Time (Europe/London)" },
  ],
  Canada: [
    { iana: "America/Toronto", label: "Eastern Time (America/Toronto)" },
    { iana: "America/Winnipeg", label: "Central Time (America/Winnipeg)" },
    { iana: "America/Edmonton", label: "Mountain Time (America/Edmonton)" },
    { iana: "America/Vancouver", label: "Pacific Time (America/Vancouver)" },
  ],
  Australia: [
    { iana: "Australia/Sydney", label: "Eastern Time (Australia/Sydney)" },
    { iana: "Australia/Adelaide", label: "Central Time (Australia/Adelaide)" },
    { iana: "Australia/Perth", label: "Western Time (Australia/Perth)" },
  ],
  Germany: [{ iana: "Europe/Berlin", label: "Central European Time (Europe/Berlin)" }],
  Singapore: [{ iana: "Asia/Singapore", label: "Singapore Time (Asia/Singapore)" }],
  "United Arab Emirates": [
    { iana: "Asia/Dubai", label: "Gulf Standard Time (Asia/Dubai)" },
  ],
};

export const COUNTRY_FLAGS: Record<string, string> = {
  "United States": "🇺🇸",
  India: "🇮🇳",
  "United Kingdom": "🇬🇧",
  Canada: "🇨🇦",
  Australia: "🇦🇺",
  Germany: "🇩🇪",
  Singapore: "🇸🇬",
  "United Arab Emirates": "🇦🇪",
};

export const SUPPORTED_COUNTRIES = Object.keys(COUNTRY_TIMEZONES);

export function isValidIanaTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function formatInTimezone(
  dateInput: Date | string,
  timezone: string,
  hour12 = true
): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const safeTz = isValidIanaTimezone(timezone) ? timezone : "UTC";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12,
    timeZoneName: "short",
  }).format(date);
}

export function formatDualTimezone(
  dateInput: Date | string,
  studentTimezone: string
): { studentLocal: string; ist: string } {
  return {
    studentLocal: formatInTimezone(dateInput, studentTimezone),
    ist: formatInTimezone(dateInput, "Asia/Kolkata"),
  };
}
