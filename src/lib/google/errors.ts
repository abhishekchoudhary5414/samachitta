export type NormalizedGoogleError = {
  status: number;
  code: string;
  message: string;
};

export function normalizeGoogleError(error: unknown): NormalizedGoogleError {
  if (error instanceof Error) {
    const possible = error as Error & { code?: number | string; response?: { status?: number }; errors?: Array<{ reason?: string }> };
    const status = typeof possible.response?.status === "number" ? possible.response.status : typeof possible.code === "number" ? possible.code : 0;
    const text = error.message || "Google API request failed.";
    const lower = text.toLowerCase();
    if (lower.includes("invalid_grant") || lower.includes("refresh token") || lower.includes("unauthorized") || status === 401) {
      return { status, code: "AUTHENTICATION_FAILED", message: "Google OAuth authentication failed. Verify the centralized refresh token and authorized scopes." };
    }
    if (lower.includes("insufficient permission") || lower.includes("forbidden") || status === 403) {
      return { status, code: "PERMISSION_DENIED", message: "The OAuth identity does not have permission for this Google resource." };
    }
    if (lower.includes("quota") || lower.includes("rate limit") || status === 429) {
      return { status, code: "QUOTA_EXCEEDED", message: "Google API quota or rate limit exceeded. Retry later." };
    }
    if (lower.includes("not enabled") || lower.includes("has not been used") || lower.includes("disabled")) {
      return { status, code: "API_DISABLED", message: "The required Google API is disabled or not available for this project." };
    }
    if (lower.includes("invalid_argument") || lower.includes("is not a valid metric") || lower.includes("is not a valid dimension") || lower.includes("configuration error") || lower.includes("are limited to")) {
      return { status, code: "CONFIGURATION_ERROR", message: text };
    }
    return { status, code: "ERROR", message: text };
  }
  return { status: 0, code: "ERROR", message: "Google API request failed." };
}
