import { describe, expect, it } from "vitest";
import { SITE_URL } from "./config";
import { pageMetadata } from "./metadata";

describe("pageMetadata", () => {
  it("uses the trailing-slash canonical URL for the homepage", () => {
    const metadata = pageMetadata("/");

    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/`);
    expect(metadata.openGraph?.url).toBe(`${SITE_URL}/`);
  });

  it("preserves canonical URLs for non-homepage routes", () => {
    const metadata = pageMetadata("/about");

    expect(metadata.alternates?.canonical).toBe(`${SITE_URL}/about`);
  });
});
