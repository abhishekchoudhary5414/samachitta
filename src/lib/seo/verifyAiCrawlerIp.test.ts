import { describe, expect, it } from "vitest";
import { ipMatchesCidr } from "./verifyAiCrawlerIp";

describe("AI crawler IP range matching", () => {
  it("matches IPv4 addresses to inclusive CIDR ranges", () => {
    expect(ipMatchesCidr("104.210.140.130", "104.210.140.128/28")).toBe(true);
    expect(ipMatchesCidr("104.210.140.145", "104.210.140.128/28")).toBe(false);
  });

  it("matches IPv6 addresses to published ranges", () => {
    expect(ipMatchesCidr("2001:4860:4801:10::25", "2001:4860:4801:10::/64")).toBe(true);
    expect(ipMatchesCidr("2001:4860:4801:11::1", "2001:4860:4801:10::/64")).toBe(false);
  });

  it("rejects malformed or family-mismatched addresses", () => {
    expect(ipMatchesCidr("not-an-ip", "104.210.140.128/28")).toBe(false);
    expect(ipMatchesCidr("2001:4860::1", "104.210.140.128/28")).toBe(false);
  });
});
