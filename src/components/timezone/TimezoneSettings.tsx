"use client";

import { useState } from "react";
import { Check, Info, Loader2, MapPin, Save } from "lucide-react";
import CountryTimezoneSelector, { LocalTimeCard } from "./CountryTimezoneSelector";
import styles from "./CountryTimezone.module.css";

const SAVE_ERROR = "Unable to save location settings.";

type Props = {
  countryCode: string | null;
  timezone: string;
  role?: "CUSTOMER" | "LIFE_COACH";
  onSaved?: () => void | Promise<void>;
};

export default function TimezoneSettings({ countryCode: initialCountry, timezone: initialTimezone, role = "CUSTOMER", onSaved }: Props) {
  const [countryCode, setCountryCode] = useState(initialCountry || "");
  const [timezone, setTimezone] = useState(initialTimezone || "");
  const [saved, setSaved] = useState({ countryCode: initialCountry || "", timezone: initialTimezone || "" });
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isCoach = role === "LIFE_COACH";
  const changed = countryCode !== saved.countryCode || timezone !== saved.timezone;
  const incomplete = !saved.countryCode || !saved.timezone;

  const save = async (confirmAvailabilityTimezone = false) => {
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ countryCode, timezone, confirmAvailabilityTimezone }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 409 && data.confirmationRequired) {
        setConfirming(true);
        return;
      }
      if (!response.ok) throw new Error(data.error || SAVE_ERROR);
      setSaved({ countryCode, timezone });
      setConfirming(false);
      setMessage("Country and time zone saved.");
      await onSaved?.();
    } catch (saveError) {
      setConfirming(false);
      setError(saveError instanceof Error ? saveError.message : SAVE_ERROR);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (country: string, zone: string) => {
    setCountryCode(country);
    setTimezone(zone);
    setMessage("");
    setConfirming(false);
  };

  return (
    <section className={styles.card} aria-labelledby="timezone-settings-heading">
      <div className={styles.heading}>
        <span className={styles.icon}><MapPin size={20} aria-hidden="true" /></span>
        <div>
          <h3 id="timezone-settings-heading">Country &amp; time zone</h3>
          <p>Session times are shown in your local time.</p>
        </div>
      </div>

      {incomplete && (
        <p className={styles.notice} role="status">
          <Info size={15} aria-hidden="true" />
          Complete your location settings so your sessions and reminders use the right local time.
        </p>
      )}

      <CountryTimezoneSelector countryCode={countryCode} timezone={timezone} disabled={saving} showClock={false} onChange={handleChange} />
      {timezone && <LocalTimeCard timezone={timezone} />}
      {isCoach && <p className={styles.help}><Info size={14} aria-hidden="true" />Your recurring availability uses this time zone.</p>}

      {confirming && (
        <div className={styles.confirm} role="alert">
          <p><Info size={16} aria-hidden="true" />Changing your time zone also changes the time zone used by all your recurring availability. Continue?</p>
          <div className={styles.confirmActions}>
            <button type="button" className={styles.save} disabled={saving} onClick={() => void save(true)}>
              {saving ? <Loader2 className={styles.spin} size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
              Yes, change it
            </button>
            <button type="button" className={styles.ghost} disabled={saving} onClick={() => setConfirming(false)}>Cancel</button>
          </div>
        </div>
      )}

      <div className={styles.footer}>
        <div className={styles.status} aria-live="polite">
          {error ? <p className={styles.error} role="alert"><Info size={15} aria-hidden="true" />{error}</p>
            : message ? <p className={styles.success}><Check size={15} aria-hidden="true" />{message}</p>
            : changed ? <p className={styles.muted}>You have unsaved changes.</p>
            : null}
        </div>
        <button type="button" className={styles.save} disabled={saving || confirming || !changed || !countryCode || !timezone} onClick={() => void save()}>
          {saving && !confirming ? <Loader2 className={styles.spin} size={16} aria-hidden="true" /> : <Save size={16} aria-hidden="true" />}
          {saving && !confirming ? "Saving…" : isCoach ? "Save location & availability zone" : "Save location"}
        </button>
      </div>
    </section>
  );
}