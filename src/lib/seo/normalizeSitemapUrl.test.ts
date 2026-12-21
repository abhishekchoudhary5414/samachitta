import { describe, expect, it } from "vitest";
import { normalizeSitemapUrl } from "./normalizeSitemapUrl";

const siteUrl = "https://www.samachitta.com";
const fallback = `${siteUrl}/courses/example-course`;

describe("normalizeSitemapUrl", () => {
  it("converts root-relative canonical paths to absolute sitemap URLs", () => {
    expect(normalizeSitemapUrl("/courses/example-course", fallback, siteUrl))
      .toBe(`${siteUrl}/courses/example-course`);
  });

  it("normalizes relative paths and strips query strings and fragments", () => {
    expect(normalizeSitemapUrl("courses/example-course?utm_source=test#details", fallback, siteUrl))
      .toBe(`${siteUrl}/courses/example-course`);
  });

  it("preserves a valid same-origin absolute canonical URL", () => {
    expect(normalizeSitemapUrl(`${siteUrl}/courses/example-course`, fallback, siteUrl))
      .toBe(`${siteUrl}/courses/example-course`);
  });

  it("uses the fallback for malformed, insecure, or off-origin canonical URLs", () => {
    expect(normalizeSitemapUrl("https://other.example/course", fallback, siteUrl)).toBe(fallback);
    expect(normalizeSitemapUrl("javascript:alert(1)", fallback, siteUrl)).toBe(fallback);
    expect(normalizeSitemapUrl("http://www.samachitta.com/course", fallback, siteUrl)).toBe(fallback);
    expect(normalizeSitemapUrl("http://[invalid", fallback, siteUrl)).toBe(fallback);
  });
});
