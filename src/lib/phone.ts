import {
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  type CountryCode,
} from "libphonenumber-js";

const displayNames = new Intl.DisplayNames(["en"], { type: "region" });

function flagOf(country: string): string {
  return [...country].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}

export const PHONE_COUNTRIES = getCountries()
  .map((iso) => ({
    iso,
    name: displayNames.of(iso) || iso,
    dial: `+${getCountryCallingCode(iso)}`,
    flag: flagOf(iso),
  }))
  .sort((a, b) => a.name.localeCompare(b.name));

const PHONE_COUNTRY_CODES = new Set<string>(getCountries());

export function isPhoneCountryCode(value: string): value is CountryCode {
  return PHONE_COUNTRY_CODES.has(value.toUpperCase());
}

export function getCountryDialCode(country: string): string | null {
  if (!isPhoneCountryCode(country)) return null;
  return `+${getCountryCallingCode(country.toUpperCase() as CountryCode)}`;
}

export function normalizePhoneNumber(value: string, country?: string): string | null {
  const input = value.trim();
  if (!input) return null;
  const region = country && isPhoneCountryCode(country) ? country.toUpperCase() as CountryCode : undefined;

  try {
    const parsed = parsePhoneNumberFromString(input, region);
    return parsed?.isValid() ? parsed.number : null;
  } catch {
    return null;
  }
}

export function isValidPhoneNumber(value: string, country?: string): boolean {
  return normalizePhoneNumber(value, country) !== null;
}
