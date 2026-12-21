export const DERIVED_GA4_METRICS = {
  averageEngagementTime: {
    label: "Average engagement time",
    description: "Derived: total user engagement duration divided by active users.",
    nativeMetrics: ["userEngagementDuration", "activeUsers"] as const,
  },
  averageEngagementTimePerSession: {
    label: "Average engagement time per session",
    description: "Derived: total user engagement duration divided by sessions.",
    nativeMetrics: ["userEngagementDuration", "sessions"] as const,
  },
} as const;

export function calculateAverageEngagementTime(userEngagementDuration: number, activeUsers: number) {
  if (!Number.isFinite(userEngagementDuration) || !Number.isFinite(activeUsers) || activeUsers <= 0) return 0;
  return userEngagementDuration / activeUsers;
}

export function calculateAverageEngagementTimePerSession(userEngagementDuration: number, sessions: number) {
  if (!Number.isFinite(userEngagementDuration) || !Number.isFinite(sessions) || sessions <= 0) return 0;
  return userEngagementDuration / sessions;
}
