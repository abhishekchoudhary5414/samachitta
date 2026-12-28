"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Search } from "lucide-react";
import { PHONE_COUNTRIES } from "@/lib/phone";
import styles from "./CountryCallingCodeSelect.module.css";

export default function CountryCallingCodeSelect({
  value,
  onChange,
  className,
  style,
  label = "Country calling code",
}: {
  value: string;
  onChange: (country: string) => void;
  className?: string;
  style?: React.CSSProperties;
  label?: string;
}) {
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const selected = PHONE_COUNTRIES.find((country) => country.iso === value.toUpperCase());
  const filtered = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return PHONE_COUNTRIES;
    return PHONE_COUNTRIES
      .filter((country) => `${country.name} ${country.iso} ${country.dial}`.toLocaleLowerCase().includes(term))
      .sort((a, b) => {
        const rank = (country: (typeof PHONE_COUNTRIES)[number]) =>
          country.name.toLocaleLowerCase().startsWith(term) || country.iso.toLocaleLowerCase() === term ? 0 : 1;
        return rank(a) - rank(b) || a.name.localeCompare(b.name);
      });
  }, [query]);

  useEffect(() => {
    if (open) searchRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActiveIndex(0);
  };

  const choose = (country: (typeof PHONE_COUNTRIES)[number]) => {
    onChange(country.iso);
    close();
  };

  const handleSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => {
        if (!filtered.length) return 0;
        const direction = event.key === "ArrowDown" ? 1 : -1;
        return (index + direction + filtered.length) % filtered.length;
      });
    } else if (event.key === "Enter" && filtered[activeIndex]) {
      event.preventDefault();
      choose(filtered[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      close();
    }
  };

  return (
    <div
      ref={rootRef}
      className={`${styles.root} ${className || ""}`}
      style={style}
      data-open={open}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <button
        type="button"
        className={styles.trigger}
        aria-label={selected ? `${label}: ${selected.name} ${selected.dial}` : label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        onClick={() => setOpen((current) => !current)}
      >
        <span>{selected ? `${selected.flag} ${selected.dial}` : "Select country"}</span>
        <ChevronDown size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className={styles.popup}>
          <label className={styles.search}>
            <Search size={16} aria-hidden="true" />
            <span className={styles.srOnly}>Search countries or calling codes</span>
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search country or code"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={filtered[activeIndex] ? `${id}-option-${filtered[activeIndex].iso}` : undefined}
            />
          </label>
          <ul id={`${id}-list`} className={styles.options} role="listbox" aria-label={label}>
            {filtered.map((country, index) => (
              <li key={country.iso} role="presentation">
                <button
                  id={`${id}-option-${country.iso}`}
                  type="button"
                  role="option"
                  aria-selected={country.iso === selected?.iso}
                  data-active={activeIndex === index}
                  className={styles.option}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => choose(country)}
                >
                  <span>{country.flag} {country.name}</span>
                  <span>{country.dial}</span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && <li className={styles.empty} role="presentation">No matching countries.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
