import { getAllCountries, getCountry, getCountriesForTimezone, getTimezonesForCountry } from "countries-and-timezones";
import { Temporal } from "@js-temporal/polyfill";

export type CountryOption = { code: string; name: string; flag: string };
export type TimezoneOption = { value: string; label: string };

const countryNameFormatter = new Intl.DisplayNames(["en"], { type: "region" });

export function countryFlag(code: string): string {
  return [...code.toUpperCase()].map((letter) => String.fromCodePoint(127397 + letter.charCodeAt(0))).join("");
}

export function getCountryOptions(): CountryOption[] {
  return Object.values(getAllCountries())
    .map((country) => ({
      code: country.id,
      name: countryNameFormatter.of(country.id) || country.name,
      flag: countryFlag(country.id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function formatZoneCity(zoneName: string): string {
  const city = zoneName.split("/").at(-1)?.replaceAll("_", " ") || zoneName;
  return city.replace(/\bSt\b/g, "St.");
}

export function getTimezoneOptions(countryCode: string): TimezoneOption[] {
  if (!getCountry(countryCode.toUpperCase())) return [];
  return (getTimezonesForCountry(countryCode.toUpperCase()) || [])
    .filter((zone) => !zone.aliasOf)
    .map((zone) => ({ value: zone.name, label: formatZoneCity(zone.name) }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function isTimezoneInCountry(countryCode: string, timezone: string): boolean {
  return Boolean(
    countryCode &&
      timezone &&
      getCountry(countryCode.toUpperCase()) &&
      getTimezoneOptions(countryCode).some((zone) => zone.value === timezone)
  );
}

export function suggestCountryForTimezone(timezone: string): string | null {
  const matches = getCountriesForTimezone(timezone);
  return matches?.[0]?.id || null;
}

export function getCurrentTimeAndOffset(timezone: string, date = new Date()): { localTime: string; offset: string } {
  try {
    const zoned = Temporal.Instant.from(date.toISOString()).toZonedDateTimeISO(timezone);
    const offset = zoned.offset;
    return {
      localTime: new Intl.DateTimeFormat(undefined, {
        timeZone: timezone,
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      }).format(date),
      offset: `UTC${offset}`,
    };
  } catch {
    return { localTime: "—", offset: "—" };
  }
}

export type LocalTimeResolution = { instant: Date; timezone: string };

/** Resolve a local wall-clock value strictly. DST gaps and repeated clock times are rejected. */
export function resolveLocalDateTime(date: string, time: string, timezone: string): LocalTimeResolution {
  if (!isTimezoneInCountryTimezoneData(timezone)) {
    throw new Error("Choose a valid IANA time zone.");
  }

  try {
    const localDateTime = Temporal.PlainDateTime.from(`${date}T${time}:00`);
    const zoned = localDateTime.toZonedDateTime(timezone, { disambiguation: "reject" });
    return { instant: new Date(Number(zoned.epochMilliseconds)), timezone };
  } catch {
    throw new Error("This local time is invalid or ambiguous because of a daylight-saving transition. Choose another time.");
  }
}

function isTimezoneInCountryTimezoneData(timezone: string): boolean {
  const zone = getTimezonesForCountry("US")?.find((item) => item.name === timezone);
  if (zone) return true;
  return getCountriesForTimezone(timezone)?.length ? true : false;
}

export function formatSessionTime(instant: Date | string, timezone: string, locale?: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: timezone,
    dateStyle: "medium",
    timeStyle: "short",
    timeZoneName: "short",
  }).format(new Date(instant));
}
