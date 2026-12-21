import { describe, expect, it } from "vitest";
import { cityLandingPath, findCityLandingLocation, getCityLandingLocationsPage, slugifyLocation } from "./city-landing";

describe("city landing URL helpers", () => {
  it("normalizes Unicode, punctuation and whitespace into URL-safe slugs", () => {
    expect(slugifyLocation("  São Paulo & Area  ")).toBe("sao-paulo-and-area");
  });

  it("rejects malformed or unknown route segments", () => {
    expect(findCityLandingLocation("bad segment", "not-a-state", "city")).toBeNull();
  });

  it("builds a canonical location path from a dataset entry", () => {
    const [location] = getCityLandingLocationsPage(0, 1);
    expect(location).toBeDefined();
    if (!location) return;

    const path = cityLandingPath("meditation", location);
    expect(path).toBe(`/courses/meditation/${location.countrySlug}/${location.stateSlug}/${location.citySlug}`);
    expect(findCityLandingLocation(location.countrySlug, location.stateSlug, location.citySlug)).toEqual(location);
  });
});
