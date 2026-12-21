import { describe, expect, it } from "vitest";
import { isAllowedByRobots, parseRobotsTxt } from "./robotsParser";

describe("robots.txt parser", () => {
  const rules = `User-agent: *\nDisallow: /private\nAllow: /private/public\n\nUser-agent: OAI-SearchBot\nAllow: /\nDisallow: /checkout\n`;

  it("parses user-agent groups and directives", () => {
    expect(parseRobotsTxt(rules)).toHaveLength(2);
    expect(isAllowedByRobots(rules, "OAI-SearchBot/1.0", "/courses")).toBe(true);
    expect(isAllowedByRobots(rules, "OAI-SearchBot/1.0", "/checkout/pay")).toBe(false);
  });

  it("uses the most specific matching rule and allow on equal-length ties", () => {
    expect(isAllowedByRobots(rules, "ExampleBot", "/private/account")).toBe(false);
    expect(isAllowedByRobots(rules, "ExampleBot", "/private/public/info")).toBe(true);
  });

  it("supports wildcard and end-anchor syntax", () => {
    const text = "User-agent: *\nDisallow: /*.pdf$\nAllow: /public/*.pdf$";
    expect(isAllowedByRobots(text, "ExampleBot", "/catalog/file.pdf")).toBe(false);
    expect(isAllowedByRobots(text, "ExampleBot", "/public/file.pdf")).toBe(true);
    expect(isAllowedByRobots(text, "ExampleBot", "/public/file.pdf?download=1")).toBe(true);
  });

  it("does not treat Google-Extended as an HTTP crawler", () => {
    const googleExtended = "User-agent: Google-Extended\nDisallow: /";
    expect(isAllowedByRobots(googleExtended, "Googlebot", "/")).toBe(true);
    expect(isAllowedByRobots(googleExtended, "Google-Extended", "/")).toBe(false);
  });
});
