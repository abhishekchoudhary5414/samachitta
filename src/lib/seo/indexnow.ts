import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/config";
import { normalizeSitemapUrl } from "./normalizeSitemapUrl";

const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const KEY_PATTERN = /^[A-Za-z0-9-]{8,128}$/;
const BATCH_SIZE = 1000;

export function getIndexNowKey(): string | null {
  const key = process.env.INDEXNOW_KEY?.trim() || "";
  return KEY_PATTERN.test(key) ? key : null;
}

export function isIndexNowEnabled(): boolean {
  return process.env.INDEXNOW_ENABLED !== "false" && Boolean(getIndexNowKey());
}

export function isIndexNowKeyRequest(candidate: string): boolean {
  const key = getIndexNowKey();
  return Boolean(key && candidate === key && process.env.INDEXNOW_ENABLED !== "false");
}

export async function submitIndexNow(paths: string[]): Promise<void> {
  if (!isIndexNowEnabled() || paths.length === 0) return;
  const key = getIndexNowKey();
  if (!key) return;

  const origin = new URL(SITE_URL);
  const urlList = [...new Set(paths.map((path) => normalizeSitemapUrl(path, "", origin.origin)).filter(Boolean))]
    .filter((url) => new URL(url).origin === origin.origin);
  if (!urlList.length) return;

  const recent = await prisma.indexNowSubmission.findMany({
    where: { url: { in: urlList }, statusCode: { in: [200, 202] }, submittedAt: { gte: new Date(Date.now() - 15 * 60_000) } },
    select: { url: true },
  }).catch(() => []);
  const alreadySubmitted = new Set(recent.map((item) => item.url));
  const pending = urlList.filter((url) => !alreadySubmitted.has(url));

  for (let offset = 0; offset < pending.length; offset += BATCH_SIZE) {
    const batch = pending.slice(offset, offset + BATCH_SIZE);
    let statusCode: number | null = null;
    let responseText = "";
    try {
      const response = await fetch(INDEXNOW_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ host: origin.hostname, key, keyLocation: `${origin.origin}/${key}.txt`, urlList: batch }),
        cache: "no-store",
        signal: AbortSignal.timeout(8_000),
      });
      statusCode = response.status;
      responseText = (await response.text()).slice(0, 500);
    } catch (error) {
      responseText = error instanceof Error ? error.message.slice(0, 500) : "IndexNow request failed";
    }
    await prisma.indexNowSubmission.createMany({
      data: batch.map((url) => ({ url, statusCode, response: responseText })),
    }).catch(() => undefined);
  }
}
