"use client";

import React from "react";
import { PHONE_COUNTRIES } from "@/lib/phone";

const DIAL_CODE_COUNTRIES = [...PHONE_COUNTRIES].sort((a, b) =>
  a.iso === "US" ? -1 : b.iso === "US" ? 1 : 0,
);

function flagOf(iso: string): string {
  return iso
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

export default function CountryDialCodeSelect({
  value,
  onChange,
  className,
  style,
}: {
  value: string;
  onChange: (dial: string) => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
      style={style}
      aria-label="Country dial code"
    >
      {DIAL_CODE_COUNTRIES.map((c) => (
        <option key={`${c.iso}-${c.dial}`} value={c.dial}>
          {flagOf(c.iso)} {c.name} ({c.dial})
        </option>
      ))}
    </select>
  );
}
