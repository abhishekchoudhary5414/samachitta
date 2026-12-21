import { google } from "googleapis";
import { googleConfig, oauthConfigured } from "./config";

let tokenCache: { accessToken: string; expiresAt: number } | null = null;

export async function getGoogleOAuthClient() {
  const config = googleConfig();
  if (!oauthConfigured()) throw new Error("Google centralized OAuth credentials are not configured.");
  const auth = new google.auth.OAuth2(config.clientId, config.clientSecret);
  auth.setCredentials({ refresh_token: config.refreshToken });
  if (tokenCache && tokenCache.expiresAt > Date.now() + 30_000) {
    auth.setCredentials({ refresh_token: config.refreshToken, access_token: tokenCache.accessToken });
  } else {
    const token = await auth.refreshAccessToken();
    const accessToken = token.credentials.access_token;
    if (!accessToken) throw new Error("Google OAuth did not return an access token.");
    tokenCache = {
      accessToken,
      expiresAt: token.credentials.expiry_date || Date.now() + 55 * 60_000,
    };
  }
  return auth;
}

export async function getGoogleAccessToken() {
  const auth = await getGoogleOAuthClient();
  const result = await auth.getAccessToken();
  const accessToken = typeof result === "string" ? result : result.token;
  if (!accessToken) throw new Error("Google access token unavailable.");
  return accessToken;
}
