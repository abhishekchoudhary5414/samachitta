import { describe, expect, it } from "vitest";
import {
  getCountryDialCode,
  isValidPhoneNumber,
  normalizePhoneNumber,
  PHONE_COUNTRIES,
} from "./phone";

describe("phone utilities", () => {
  it("uses libphonenumber metadata for country calling codes worldwide", () => {
    expect(getCountryDialCode("US")).toBe("+1");
    expect(getCountryDialCode("IN")).toBe("+91");
    expect(PHONE_COUNTRIES.length).toBeGreaterThan(200);
  });

  it("normalizes valid national numbers using the selected region", () => {
    expect(normalizePhoneNumber("(415) 555-2671", "US")).toBe("+14155552671");
    expect(normalizePhoneNumber("020 7946 0018", "GB")).toBe("+442079460018");
  });

  it("rejects invalid and unsupported phone entries", () => {
    expect(isValidPhoneNumber("123", "US")).toBe(false);
    expect(normalizePhoneNumber("4155552671", "ZZ")).toBeNull();
    expect(getCountryDialCode("ZZ")).toBeNull();
  });
});
