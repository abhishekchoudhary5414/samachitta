import { isIP } from "node:net";
import { AI_CRAWLERS } from "@/data/seo/aiCrawlers";

type IpFamily = 4 | 6;
type Cidr = { family: IpFamily; prefix: number; network: bigint };
const cache = new Map<string, { expiresAt: number; ranges: Cidr[] | null }>();
const CACHE_MS = 60 * 60 * 1000;
const MAX_RANGE_RESPONSE = 1_000_000;

function parseIp(ip: string): { family: IpFamily; value: bigint } | null {
  const family = isIP(ip) as IpFamily;
  if (family === 4) {
    const parts = ip.split(".").map(Number);
    if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return null;
    return { family, value: parts.reduce((value, part) => (value << BigInt(8)) | BigInt(part), BigInt(0)) };
  }
  if (family !== 6) return null;
  let input = ip.toLowerCase();
  if (input.includes(".")) {
    const lastColon = input.lastIndexOf(":");
    const v4 = parseIp(input.slice(lastColon + 1));
    if (!v4 || v4.family !== 4) return null;
    input = `${input.slice(0, lastColon)}:${((v4.value >> BigInt(16)) & BigInt(0xffff)).toString(16)}:${(v4.value & BigInt(0xffff)).toString(16)}`;
  }
  const sections = input.split("::");
  if (sections.length > 2) return null;
  const left = sections[0] ? sections[0].split(":") : [];
  const right = sections.length === 2 && sections[1] ? sections[1].split(":") : [];
  const fill = sections.length === 2 ? 8 - left.length - right.length : 0;
  if ((sections.length === 1 && left.length !== 8) || fill < 0 || (sections.length === 2 && fill < 1)) return null;
  const groups = [...left, ...Array.from({ length: fill }, () => "0"), ...right];
  if (groups.length !== 8 || groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  return { family, value: groups.reduce((value, group) => (value << BigInt(16)) | BigInt(`0x${group}`), BigInt(0)) };
}

function parseCidr(value: string): Cidr | null {
  const [ip, prefixText] = value.split("/");
  const parsed = parseIp(ip);
  if (!parsed) return null;
  const bits = parsed.family === 4 ? 32 : 128;
  const prefix = prefixText === undefined ? bits : Number(prefixText);
  if (!Number.isInteger(prefix) || prefix < 0 || prefix > bits) return null;
  const mask = prefix === 0 ? BigInt(0) : ((BigInt(1) << BigInt(prefix)) - BigInt(1)) << BigInt(bits - prefix);
  return { family: parsed.family, prefix, network: parsed.value & mask };
}

export function ipMatchesCidr(ip: string, range: string): boolean {
  const parsed = parseIp(ip);
  const cidr = parseCidr(range);
  return parsed && cidr ? parsedMatchesCidr(parsed, cidr) : false;
}

function parsedMatchesCidr(parsed: { family: IpFamily; value: bigint }, cidr: Cidr): boolean {
  if (!parsed || !cidr || parsed.family !== cidr.family) return false;
  const bits = parsed.family === 4 ? 32 : 128;
  const mask = cidr.prefix === 0 ? BigInt(0) : ((BigInt(1) << BigInt(cidr.prefix)) - BigInt(1)) << BigInt(bits - cidr.prefix);
  return (parsed.value & mask) === cidr.network;
}

function collectCidrStrings(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectCidrStrings);
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const direct = [record.ipv4Prefix, record.ipv6Prefix].filter((item): item is string => typeof item === "string");
  return [...direct, ...Object.values(record).flatMap(collectCidrStrings)];
}

async function getRanges(token: string): Promise<Cidr[] | null> {
  const crawler = AI_CRAWLERS.find((item) => item.token === token);
  const url = crawler?.ipVerificationUrl;
  if (!url || crawler.ipVerification !== "published-ip-ranges") return null;
  const cached = cache.get(token);
  if (cached && cached.expiresAt > Date.now()) return cached.ranges;
  try {
    const response = await fetch(url, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4_000), headers: { Accept: "application/json" } });
    const length = Number(response.headers.get("content-length") || 0);
    if (!response.ok || (length && length > MAX_RANGE_RESPONSE)) throw new Error("Crawler range response unavailable");
    const text = (await response.text()).slice(0, MAX_RANGE_RESPONSE);
    const json: unknown = JSON.parse(text);
    const ranges = collectCidrStrings(json).flatMap((range) => {
      const parsed = parseCidr(range);
      return parsed ? [parsed] : [];
    });
    if (!ranges.length) throw new Error("No published crawler ranges found");
    cache.set(token, { expiresAt: Date.now() + CACHE_MS, ranges });
    return ranges;
  } catch {
    cache.set(token, { expiresAt: Date.now() + 60_000, ranges: null });
    return null;
  }
}

export async function preloadAiCrawlerIpRanges(token: string): Promise<void> {
  await getRanges(token);
}

/** Returns null when no official range is available or its feed could not be verified. */
export async function verifyAiCrawlerIp(token: string, sourceIp: string | null): Promise<boolean | null> {
  if (!sourceIp || !parseIp(sourceIp)) return null;
  const ranges = await getRanges(token);
  if (!ranges) return null;
  const parsed = parseIp(sourceIp);
  return parsed ? ranges.some((range) => parsedMatchesCidr(parsed, range)) : null;
}
