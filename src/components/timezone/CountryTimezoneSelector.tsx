"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check, ChevronDown, Clock, Moon, Search, Sun, Sunrise, Sunset } from "lucide-react";
import {
  getCountryOptions,
  getCurrentTimeAndOffset,
  getTimezoneOptions,
  isTimezoneInCountry,
  suggestCountryForTimezone,
} from "@/lib/country-timezone";
import styles from "./CountryTimezone.module.css";

/* ============ Helpers ============ */
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/** Best starting time zone for a country: the only one, or the browser's if it belongs to it. */
function defaultZone(countryCode: string) {
  const zones = getTimezoneOptions(countryCode);
  if (zones.length === 1) return zones[0].value;
  const detected = browserZone();
  return zones.some((zone) => zone.value === detected) ? detected : "";
}

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

/* ============ Live clocks ============ */
export function LocalTimeDisplay({ timezone }: { timezone: string }) {
  const now = useNow();
  if (!timezone) return null;
  const formatted = now ? getCurrentTimeAndOffset(timezone, now) : null;
  return (
    <span className={styles.localTime}>
      <Clock size={14} aria-hidden="true" />
      {formatted ? `${formatted.localTime} (${formatted.offset})` : "Checking local time…"}
    </span>
  );
}

const DAY_PARTS = [
  { until: 5, key: "night", label: "Night", Icon: Moon },
  { until: 8, key: "dawn", label: "Early morning", Icon: Sunrise },
  { until: 17, key: "day", label: "Daytime", Icon: Sun },
  { until: 20, key: "dusk", label: "Evening", Icon: Sunset },
  { until: 24, key: "night", label: "Night", Icon: Moon },
] as const;

/** Large live clock that changes look with the time of day in the chosen zone. */
export function LocalTimeCard({ timezone }: { timezone: string }) {
  const now = useNow();
  const formatters = useMemo(() => {
    try {
      return {
        time: new Intl.DateTimeFormat(undefined, { timeZone: timezone, hour: "numeric", minute: "2-digit", second: "2-digit" }),
        hour: new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }),
        date: new Intl.DateTimeFormat(undefined, { timeZone: timezone, weekday: "long", month: "long", day: "numeric" }),
      };
    } catch {
      return null;
    }
  }, [timezone]);

  if (!timezone || !formatters) return null;
  if (!now) {
    return <div className={styles.clock} data-part="day"><span className={styles.clockMeta}>Checking local time…</span></div>;
  }

  const parts = formatters.time.formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const hour24 = Number(formatters.hour.format(now));
  const part = DAY_PARTS.find((p) => hour24 < p.until) ?? DAY_PARTS[0];
  const offset = getCurrentTimeAndOffset(timezone, now).offset;

  return (
    <div className={styles.clock} data-part={part.key}>
      <span className={styles.clockIcon}><part.Icon size={24} aria-hidden="true" /></span>
      <div className={styles.clockTime}>
        <strong>{get("hour")}:{get("minute")}<small>:{get("second")}</small></strong>
        {get("dayPeriod") && <span>{get("dayPeriod")}</span>}
      </div>
      <p className={styles.clockMeta}>
        <span>{formatters.date.format(now)}</span>
        <span>{offset}, {part.label}</span>
      </p>
    </div>
  );
}

/* ============ Country combobox ============ */
type SelectProps = { required?: boolean; disabled?: boolean };

export function CountrySelector({ value, onChange, required = false, disabled = false }: SelectProps & { value: string; onChange: (code: string) => void }) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const countries = useMemo(() => getCountryOptions(), []);
  const selected = countries.find((country) => country.code === value);
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return term ? countries.filter((country) => `${country.name} ${country.code}`.toLowerCase().includes(term)) : countries;
  }, [countries, query]);

  useEffect(() => {
    if (open) listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const choose = (code: string) => {
    onChange(code);
    setQuery("");
    setOpen(false);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => Math.min(Math.max(index + step, 0), filtered.length - 1));
    } else if (event.key === "Enter" && open && filtered[active]) {
      event.preventDefault();
      choose(filtered[active].code);
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className={styles.field}>
      <label htmlFor={`${id}-input`}>Country{required ? " *" : ""}</label>
      <div
        className={styles.control}
        data-open={open}
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
      >
        <Search size={17} aria-hidden="true" />
        <input
          id={`${id}-input`}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open && filtered[active] ? `${id}-${filtered[active].code}` : undefined}
          placeholder="Search or select a country"
          value={open ? query : selected ? `${selected.flag}  ${selected.name}` : query}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setActive(Math.max(0, countries.findIndex((country) => country.code === value)));
          }}
          onChange={(event) => { setQuery(event.target.value); setActive(0); setOpen(true); }}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          required={required && !value}
          autoComplete="country-name"
        />
        <ChevronDown className={styles.chevron} size={17} aria-hidden="true" />
        {open && !disabled && (
          <ul ref={listRef} id={`${id}-list`} className={styles.options} role="listbox" aria-label="Countries">
            {filtered.length ? filtered.map((country, index) => (
              <li
                key={country.code}
                id={`${id}-${country.code}`}
                className={styles.option}
                role="option"
                aria-selected={value === country.code}
                data-active={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActive(index)}
                onClick={() => choose(country.code)}
              >
                <span className={styles.flag} aria-hidden="true">{country.flag}</span>
                <span>{country.name}</span>
                <small>{country.code}</small>
                {value === country.code && <Check size={16} aria-hidden="true" />}
              </li>
            )) : <li className={styles.noResults}>No matching country found.</li>}
          </ul>
        )}
      </div>
      <input type="hidden" name="countryCode" value={value} required={required} />
    </div>
  );
}

/* ============ Time zone select ============ */
export function TimezoneSelector({
  countryCode, value, onChange, required = false, disabled = false, showClock = true,
}: SelectProps & { countryCode: string; value: string; onChange: (timezone: string) => void; showClock?: boolean }) {
  const id = useId();
  const zones = countryCode ? getTimezoneOptions(countryCode) : [];

  return (
    <div className={styles.field}>
      <label htmlFor={id}>Time zone{required ? " *" : ""}</label>
      <div className={styles.control}>
        <select
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required={required}
          disabled={disabled || !countryCode || zones.length === 0}
        >
          <option value="">{countryCode ? "Select your time zone" : "Select a country first"}</option>
          {zones.map((zone) => <option key={zone.value} value={zone.value}>{zone.label} — {zone.value}</option>)}
        </select>
        <ChevronDown className={styles.chevron} size={17} aria-hidden="true" />
      </div>
      {showClock && value && <LocalTimeDisplay timezone={value} />}
      {countryCode && zones.length === 0 && <small className={styles.help}>No selectable time zones are available for this country.</small>}
    </div>
  );
}

/* ============ Combined picker ============ */
export default function CountryTimezoneSelector({
  countryCode, timezone, onChange, required = false, disabled = false, showClock = true,
}: SelectProps & { countryCode: string; timezone: string; onChange: (countryCode: string, timezone: string) => void; showClock?: boolean }) {
  const initialized = useRef(false);

  // Pre-fill once from the browser language and time zone. No location permission is requested.
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;

    if (countryCode) {
      if (!timezone || !isTimezoneInCountry(countryCode, timezone)) onChange(countryCode, defaultZone(countryCode));
      return;
    }
    const region = new Intl.Locale(navigator.language).region || "";
    const country = region && getTimezoneOptions(region).length ? region : suggestCountryForTimezone(browserZone()) || "";
    if (country) onChange(country, defaultZone(country));
  }, [countryCode, onChange, timezone]);

  return (
    <div className={styles.selectorGrid}>
      <CountrySelector value={countryCode} onChange={(next) => onChange(next, defaultZone(next))} required={required} disabled={disabled} />
      <TimezoneSelector
        countryCode={countryCode}
        value={timezone}
        onChange={(next) => onChange(countryCode, next)}
        required={required}
        disabled={disabled}
        showClock={showClock}
      />
      {!countryCode && <p className={styles.help}>We suggest a country using your browser language and time zone. No location permission is requested.</p>}
    </div>
  );
}