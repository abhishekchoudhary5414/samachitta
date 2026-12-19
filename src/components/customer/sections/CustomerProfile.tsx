"use client";

import { useState } from "react";
import { Calendar, Check, ChevronDown, Coins, Info, Loader2, Mail, User, Users } from "lucide-react";
import { CURRENCY_OPTIONS, isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import TimezoneSettings from "@/components/timezone/TimezoneSettings";
import styles from "./CustomerProfile.module.css";

const MANDALA_ANGLES = [0, 30, 60, 90, 120, 150];
const CURRENCY_ERROR = "Unable to save currency preference.";

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => Array.from(word)[0].toUpperCase()).join("");
}

type Props = {
  user: {
    name: string;
    email: string;
    timezone: string;
    countryCode: string | null;
    currency: string;
    dob?: Date | string | null;
    gender?: string | null;
  };
};

export default function CustomerProfile({ user }: Props) {
  const [currency, setCurrency] = useState<CurrencyCode>(isCurrencyCode(user.currency) ? user.currency : "USD");
  const [currencyMessage, setCurrencyMessage] = useState("");
  const [currencyError, setCurrencyError] = useState("");
  const [savingCurrency, setSavingCurrency] = useState(false);

  const initials = getInitials(user.name);
  const formattedDob = user.dob
    ? new Date(user.dob).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })
    : "Not set";
  const details = [
    { label: "Email", value: user.email, Icon: Mail },
    { label: "Date of birth", value: formattedDob, Icon: Calendar },
    { label: "Gender", value: user.gender || "Not set", Icon: Users },
    { label: "Currency", value: currency, Icon: Coins },
  ];

  const saveCurrency = async (value: string) => {
    if (!isCurrencyCode(value) || value === currency) return;
    const previous = currency;
    setCurrency(value);
    setCurrencyMessage("");
    setCurrencyError("");
    setSavingCurrency(true);
    try {
      const response = await fetch("/api/account/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: value }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || CURRENCY_ERROR);
      setCurrencyMessage("Currency preference saved.");
    } catch (error) {
      setCurrency(previous);
      setCurrencyError(error instanceof Error ? error.message : CURRENCY_ERROR);
    } finally {
      setSavingCurrency(false);
    }
  };

  return (
    <section className={styles.panel} aria-labelledby="profile-heading">
      <h2 id="profile-heading" className={styles.heading}>Your Mindful Profile</h2>
      <p className={styles.lead}>The details behind your meditation and manifestation journey, all in one calm place.</p>

      <div className={styles.hero}>
        <svg className={styles.art} viewBox="0 0 200 200" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">
          <circle cx="100" cy="100" r="62" />
          <circle cx="100" cy="100" r="78" strokeDasharray="1 7" strokeLinecap="round" />
          {MANDALA_ANGLES.map((angle) => (
            <ellipse key={angle} cx="100" cy="100" rx="96" ry="34" transform={`rotate(${angle} 100 100)`} />
          ))}
        </svg>
        <span className={styles.avatar} aria-hidden="true">{initials || <User size={34} />}</span>
        <div className={styles.identity}>
          <p className={styles.name}>{user.name}</p>
          <p className={styles.motto}>Breathe. Believe. Become.</p>
        </div>
      </div>

      <dl className={styles.details}>
        {details.map(({ label, value, Icon }) => (
          <div key={label} className={styles.detail}>
            <dt className={styles.term}>
              <span className={styles.icon}><Icon size={18} aria-hidden="true" /></span>
              {label}
            </dt>
            <dd className={styles.value}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.settings}>
        <section className={styles.currencyCard} aria-labelledby="currency-heading">
          <div className={styles.cardHead}>
            <span className={styles.icon}><Coins size={18} aria-hidden="true" /></span>
            <div>
              <h3 id="currency-heading">Checkout currency</h3>
              <p>Course prices are shown in this currency.</p>
            </div>
          </div>
          <div className={styles.field}>
            <label htmlFor="account-currency">Preferred currency</label>
            <div className={styles.control}>
              <select id="account-currency" value={currency} onChange={(event) => void saveCurrency(event.target.value)} disabled={savingCurrency}>
                {CURRENCY_OPTIONS.map((option) => (
                  <option key={option.code} value={option.code}>{option.code} — {option.label}</option>
                ))}
              </select>
              {savingCurrency ? <Loader2 className={styles.spin} size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}
            </div>
          </div>
          {currencyMessage && <p className={styles.success} role="status"><Check size={15} aria-hidden="true" />{currencyMessage}</p>}
          {currencyError && <p className={styles.error} role="alert"><Info size={15} aria-hidden="true" />{currencyError}</p>}
        </section>

        <TimezoneSettings countryCode={user.countryCode} timezone={user.timezone} />
      </div>
    </section>
  );
}