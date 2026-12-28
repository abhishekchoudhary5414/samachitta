"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, RefreshCw, ShieldCheck } from "lucide-react";
import { GOOGLE_OAUTH_SCOPE_REQUIREMENTS } from "@/lib/google/scopes";
import styles from "./GoogleOAuthVerification.module.css";

interface PublicPageCheck {
  path: string;
  origin: string;
  requestedUrl: string;
  finalUrl: string | null;
  status: number | null;
  reachable: boolean;
  canonical: boolean;
  redirected: boolean;
  error?: string;
}

interface VerificationStatus {
  canonicalUrl: string;
  googleSiteVerificationConfigured: boolean;
  checks: PublicPageCheck[];
}

export default function GoogleOAuthVerification() {
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadStatus = useCallback(async (): Promise<{
    status: VerificationStatus | null;
    error: string;
  }> => {
    try {
      const response = await fetch("/api/admin/google-oauth-verification", {
        cache: "no-store",
      });
      const result: VerificationStatus & { error?: string } = await response.json();
      if (!response.ok) {
        return {
          status: null,
          error: result.error || "Unable to check verification status.",
        };
      }
      return { status: result, error: "" };
    } catch (cause) {
      return {
        status: null,
        error: cause instanceof Error ? cause.message : "Unable to check verification status.",
      };
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    const result = await loadStatus();
    setStatus(result.status);
    setError(result.error);
    setLoading(false);
  }, [loadStatus]);

  useEffect(() => {
    let active = true;
    void loadStatus().then((result) => {
      if (!active) return;
      setStatus(result.status);
      setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadStatus]);

  const checks = status?.checks ?? [];
  const homeChecks = checks.filter((check) => check.path === "/");
  const privacyChecks = checks.filter((check) => check.path === "/privacy-policy");
  const allPublicPagesReachable =
    checks.length > 0 && checks.every((check) => check.reachable && check.canonical);

  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            <ShieldCheck size={15} aria-hidden="true" />
            Search & OAuth compliance
          </span>
          <h1 className={styles.title}>Google OAuth Verification</h1>
          <p className={styles.intro}>
            Technical checks are automated where possible. Domain ownership and Google Cloud settings remain manual until confirmed in their respective consoles.
          </p>
        </div>
        <button type="button" className={styles.refresh} onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={16} aria-hidden="true" className={loading ? styles.spinning : undefined} />
          {loading ? "Checking…" : "Refresh checks"}
        </button>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}

      <section className={styles.card} aria-labelledby="public-checks-title">
        <div className={styles.cardHeader}>
          <div>
            <h2 id="public-checks-title" className={styles.cardTitle}>Public accessibility and canonical host</h2>
            <p className={styles.description}>
              Requests are made server-to-server without the admin session cookie.
            </p>
          </div>
          <span className={`${styles.badge} ${allPublicPagesReachable ? styles.good : styles.pending}`}>
            {loading ? "Checking" : allPublicPagesReachable ? "Passed" : "Needs review"}
          </span>
        </div>
        {status ? (
          <>
            <p className={styles.canonical}>Configured canonical URL: <strong>{status.canonicalUrl}</strong></p>
            <div className={styles.checkGrid}>
              {[
                { title: "Homepage", items: homeChecks },
                { title: "Privacy policy", items: privacyChecks },
              ].map(({ title, items }) => (
                <div className={styles.checkGroup} key={title}>
                  <h3>{title}</h3>
                  {items.map((check) => (
                    <div className={styles.checkRow} key={check.requestedUrl}>
                      <span className={styles.checkUrl}>{check.requestedUrl}</span>
                      <span className={`${styles.badge} ${check.reachable && check.canonical ? styles.good : styles.bad}`}>
                        {check.status ?? "No response"}
                      </span>
                      <span className={styles.checkDetail}>
                        {check.error || (check.canonical
                          ? check.redirected ? `Redirected to canonical: ${check.finalUrl}` : "Reachable at canonical URL"
                          : check.reachable ? `Reachable, but final URL is not canonical: ${check.finalUrl}` : "Not publicly reachable")}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </>
        ) : !error ? (
          <p className={styles.description} role="status">Checking public routes…</p>
        ) : null}
      </section>

      <section className={styles.card} aria-labelledby="site-verification-title">
        <div className={styles.cardHeader}>
          <div>
            <h2 id="site-verification-title" className={styles.cardTitle}>Google site verification</h2>
            <p className={styles.description}>
              The root Metadata API emits the verification tag only when the configured value passes validation.
            </p>
          </div>
          <span className={`${styles.badge} ${status?.googleSiteVerificationConfigured ? styles.good : styles.pending}`}>
            {status?.googleSiteVerificationConfigured ? "Token configured" : "Missing or invalid"}
          </span>
        </div>
        <p className={styles.note}>
          A configured token is not proof of ownership. Confirm the property in Search Console; this dashboard does not claim ownership is verified.
        </p>
        <p className={styles.manualStatus}><strong>Ownership status:</strong> Not confirmed here — verify it in Google Search Console.</p>
      </section>

      <section className={styles.card} aria-labelledby="authorized-domains-title">
        <div className={styles.cardHeader}>
          <div>
            <h2 id="authorized-domains-title" className={styles.cardTitle}>Authorized-domain checklist</h2>
            <p className={styles.description}>These Google account and Cloud Console settings cannot be read from this website.</p>
          </div>
          <span className={`${styles.badge} ${styles.pending}`}>Manual confirmation</span>
        </div>
        <ol className={styles.checklist}>
          <li><strong>Search Console:</strong> add a Domain property for <code>samachitta.com</code>, copy the TXT record Google issues, add it at the DNS root (<code>@</code> or the DNS provider’s apex/blank host field), wait for DNS propagation and select Verify. Do not replace existing TXT records or guess the value. A Domain property covers the root domain, www and both protocols; a Google Cloud project owner/editor should verify it.</li>
          <li><strong>Google Cloud authorized domain:</strong> in Google Auth Platform → Branding, add <code>samachitta.com</code>. Google authorizes the registrable domain; <code>www</code> is covered by it.</li>
          <li><strong>OAuth app details:</strong> set the homepage to <code>https://www.samachitta.com/</code> and the privacy URL to <code>https://www.samachitta.com/privacy-policy</code>. Link the same public policy on the homepage and in the OAuth configuration; keep the terms URL accessible too.</li>
          <li><strong>Redirect URIs:</strong> this website uses its own email/password sign-in and has no Google sign-in callback. Do not add an invented production callback URL; register a redirect only for an actual OAuth callback flow.</li>
        </ol>
        <div className={styles.resourceLinks}>
          <a href="https://search.google.com/search-console/welcome" target="_blank" rel="noreferrer">
            Open Search Console <ExternalLink size={14} aria-hidden="true" />
          </a>
          <a href="https://console.cloud.google.com/auth/branding" target="_blank" rel="noreferrer">
            Open Google Cloud OAuth branding <ExternalLink size={14} aria-hidden="true" />
          </a>
          <a href="https://support.google.com/cloud/answer/13463073" target="_blank" rel="noreferrer">
            Review Google OAuth verification requirements <ExternalLink size={14} aria-hidden="true" />
          </a>
        </div>
      </section>

      <section className={styles.card} aria-labelledby="oauth-scopes-title">
        <div className={styles.cardHeader}>
          <div>
            <h2 id="oauth-scopes-title" className={styles.cardTitle}>Scopes required by current Google integrations</h2>
            <p className={styles.description}>
              These are code-level requirements, not a report of the scopes granted to the configured refresh token.
            </p>
          </div>
          <span className={`${styles.badge} ${styles.pending}`}>Grant not verified</span>
        </div>
        <ul className={styles.scopeList}>
          {GOOGLE_OAUTH_SCOPE_REQUIREMENTS.map((item) => (
            <li key={item.scope} className={styles.scopeItem}>
              <strong>{item.service}</strong>
              <code>{item.scope}</code>
              <span>{item.purpose}</span>
              {"reviewNote" in item && <span className={styles.note}>{item.reviewNote}</span>}
            </li>
          ))}
        </ul>
        <p className={styles.note}>
          The server uses a refresh token provisioned outside the website; the app does not initiate Google consent or inspect the token’s granted scopes. Confirm the actual grant in Google’s OAuth tooling and re-authorize with only the permissions needed for enabled features.
        </p>
        <p className={styles.note}>
          Google classifies scopes in Cloud Console. If the public app uses restricted scopes, verification and an annual security assessment may apply; confirm current requirements before publishing.
        </p>
      </section>

      <section className={styles.card} aria-labelledby="readiness-title">
        <h2 id="readiness-title" className={styles.cardTitle}>Verification readiness checklist</h2>
        <ul className={styles.checklist}>
          <li><strong>{allPublicPagesReachable ? "Passed:" : "Check:"}</strong> homepage and privacy policy respond publicly and resolve to the configured canonical host.</li>
          <li><strong>Manual:</strong> confirm Search Console ownership using DNS TXT or another Google-approved method; ownership is not asserted by the site tag alone.</li>
          <li><strong>Manual:</strong> confirm <code>samachitta.com</code> is an authorized domain in the Google Cloud OAuth configuration and the homepage/privacy links match the verified property.</li>
          <li><strong>Manual:</strong> inspect the actual refresh-token grant, replace revoked/expired credentials, and test the enabled Drive, Calendar, Search Console, Analytics, and Tag Manager features.</li>
          <li><strong>Manual:</strong> review scope classifications and justify the broad Drive permission against narrower alternatives; confirm the deployed database/provider’s encryption-at-rest and access controls.</li>
        </ul>
      </section>
    </div>
  );
}
