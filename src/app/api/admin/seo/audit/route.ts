import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { PAGE_SEO, PUBLIC_ROUTES, SITE_URL } from "@/lib/seo/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDITS_PER_MINUTE = 3;
const auditTimestamps = new Map<string, number[]>();
const BATCH_SIZE = 3;
const URL_LIMIT = 12;
const MAX_BODY_BYTES = 1_000_000;

function issue(severity: "critical" | "warning" | "passed" | "not-checked", url: string, message: string, recommendation?: string) {
  return { severity, url, message, ...(recommendation ? { recommendation } : {}) };
}

async function checkPage(origin: URL, path: string) {
  const url = new URL(path, origin);
  try {
    const response = await fetch(url, {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(5_000),
      headers: { Accept: "text/html" },
    });
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !type.includes("text/html")) {
      return { url: url.toString(), status: response.status, issues: [issue(response.status >= 500 ? "critical" : "warning", url.toString(), `HTTP ${response.status}; expected an HTML response.`, "Check the route and server response.")] };
    }
    const contentLength = Number(response.headers.get("content-length") || 0);
    if (contentLength > MAX_BODY_BYTES) {
      return { url: url.toString(), status: response.status, issues: [issue("warning", url.toString(), "Response exceeded the audit body-size limit.", "Review this page manually.")] };
    }
    const html = (await response.text()).slice(0, MAX_BODY_BYTES);
    const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/<[^>]+>/g, "").trim();
    const description = html.match(/<meta\s+[^>]*name=["']description["'][^>]*content=["']([^"']*)["'][^>]*>/i)?.[1]
      ?? html.match(/<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']description["'][^>]*>/i)?.[1];
    const canonical = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i)?.[1]
      ?? html.match(/<link\s+[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i)?.[1];
    const robots = html.match(/<meta\s+[^>]*name=["']robots["'][^>]*content=["']([^"']*)["'][^>]*>/i)?.[1]?.toLowerCase() || "";
    const openGraphTitle = /<meta\s+[^>]*property=["']og:title["']/i.test(html);
    const twitterCard = /<meta\s+[^>]*name=["']twitter:card["']/i.test(html);
    const h1Count = (html.match(/<h1(?:\s|>)/gi) || []).length;
    const issues = [];
    if (!title) issues.push(issue("critical", url.toString(), "Missing title element.", "Add a unique, descriptive page title."));
    else issues.push(issue("passed", url.toString(), "Title element is present."));
    if (!description) issues.push(issue("warning", url.toString(), "Missing meta description.", "Add a concise page-specific description."));
    else issues.push(issue("passed", url.toString(), "Meta description is present."));
    if (!canonical) issues.push(issue("warning", url.toString(), "Canonical URL was not detected.", "Add a canonical URL for the preferred page version."));
    else {
      try {
        const canonicalUrl = new URL(canonical, origin);
        if (canonicalUrl.origin !== origin.origin || canonicalUrl.protocol !== "https:") {
          issues.push(issue("warning", url.toString(), "Canonical URL is not on the configured HTTPS site origin.", "Review whether this canonical is intentional."));
        } else {
          issues.push(issue("passed", url.toString(), "Canonical URL is present and uses the configured site origin."));
        }
      } catch {
        issues.push(issue("warning", url.toString(), "Canonical URL is invalid.", "Replace it with a valid absolute or site-relative URL."));
      }
    }
    if (h1Count === 0) issues.push(issue("warning", url.toString(), "No H1 heading was detected.", "Add one descriptive H1 heading."));
    else if (h1Count > 1) issues.push(issue("warning", url.toString(), `Detected ${h1Count} H1 headings.`, "Review heading hierarchy; use one primary H1 where appropriate."));
    else issues.push(issue("passed", url.toString(), "One H1 heading was detected."));
    if (robots.includes("noindex")) issues.push(issue("warning", url.toString(), "Robots metadata contains noindex on a sampled public route.", "Confirm that this public page should remain out of search indexes."));
    else issues.push(issue("passed", url.toString(), "No noindex directive was detected."));
    if (!openGraphTitle) issues.push(issue("warning", url.toString(), "Open Graph title metadata was not detected."));
    if (!twitterCard) issues.push(issue("warning", url.toString(), "Twitter Card metadata was not detected."));
    if (/\b(?:#\s?1|number\s+one|best[- ]rated|highest[- ]rated)\b/i.test(html)) {
      issues.push(issue("warning", url.toString(), "Potential unsupported ranking claim found in sampled HTML.", "Verify any superiority or ranking statement against current, independent evidence."));
    }

    const jsonLdBlocks = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
    if (jsonLdBlocks.length) {
      for (const match of jsonLdBlocks) {
        try {
          JSON.parse(match[1]);
        } catch {
          issues.push(issue("warning", url.toString(), "A JSON-LD script is not valid JSON.", "Validate and serialize the structured data before rendering."));
        }
      }
      if (!issues.some((item) => item.message.includes("not valid JSON"))) issues.push(issue("passed", url.toString(), `${jsonLdBlocks.length} JSON-LD block(s) parsed as valid JSON.`));
    } else {
      issues.push(issue("not-checked", url.toString(), "No JSON-LD block found in this page response."));
    }

    const internalLinks = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)]
      .map((match) => match[1])
      .filter((href): href is string => Boolean(href))
      .slice(0, 30);
    return { url: url.toString(), status: response.status, title: title || null, description: description?.trim() || null, internalLinks, issues };
  } catch {
    return { url: url.toString(), status: null, issues: [issue("critical", url.toString(), "The page could not be fetched within the diagnostic timeout.", "Check production availability and network configuration.")] };
  }
}

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const now = Date.now();
  const recent = (auditTimestamps.get(session.userId) || []).filter((timestamp) => now - timestamp < 60_000);
  if (recent.length >= MAX_AUDITS_PER_MINUTE) {
    return NextResponse.json({ error: "SEO audits are rate limited. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  }
  recent.push(now);
  auditTimestamps.set(session.userId, recent);

  let origin: URL;
  try {
    origin = new URL(SITE_URL);
    if (origin.protocol !== "https:" || !["samachitta.com", "www.samachitta.com"].includes(origin.hostname)) throw new Error("Unapproved audit origin");
  } catch {
    return NextResponse.json({ error: "Configured site origin is not an allowed production origin." }, { status: 503 });
  }

  const paths = [...new Set(["/", ...PUBLIC_ROUTES])].slice(0, URL_LIMIT);
  const pages = [];
  for (let index = 0; index < paths.length; index += BATCH_SIZE) {
    pages.push(...await Promise.all(paths.slice(index, index + BATCH_SIZE).map((path) => checkPage(origin, path))));
  }

  const titleGroups = new Map<string, string[]>();
  const descriptionGroups = new Map<string, string[]>();
  for (const page of pages) {
    if ("title" in page && page.title) {
      const normalizedTitle = page.title.trim().toLocaleLowerCase();
      titleGroups.set(normalizedTitle, [...(titleGroups.get(normalizedTitle) || []), page.url]);
    }
    if ("description" in page && page.description) {
      const normalizedDescription = page.description.trim().toLocaleLowerCase();
      descriptionGroups.set(normalizedDescription, [...(descriptionGroups.get(normalizedDescription) || []), page.url]);
    }
  }
  const duplicates = [
    ...[...titleGroups.values()].filter((urls) => urls.length > 1).map((urls) => ({ urls, severity: "warning" as const, message: "Duplicate title detected across sampled pages.", recommendation: "Make each page title distinct and representative of its content." })),
    ...[...descriptionGroups.values()].filter((urls) => urls.length > 1).map((urls) => ({ urls, severity: "warning" as const, message: "Duplicate meta description detected across sampled pages.", recommendation: "Write distinct descriptions that summarize each page." })),
  ];
  const allIssues = pages.flatMap((page) => page.issues);
  for (const duplicate of duplicates) {
    for (const url of duplicate.urls) allIssues.push(issue(duplicate.severity, url, duplicate.message, duplicate.recommendation));
  }

  const candidateLinks = [...new Set(pages.flatMap((page) => "internalLinks" in page ? page.internalLinks : []))]
    .filter((href): href is string => typeof href === "string");
  const safeInternalLinks = candidateLinks.flatMap((href) => {
    try {
      const link = new URL(href, origin);
      return link.origin === origin.origin && ["https:", "http:"].includes(link.protocol) ? [link] : [];
    } catch {
      return [];
    }
  }).slice(0, 12);
  for (let index = 0; index < safeInternalLinks.length; index += BATCH_SIZE) {
    const results = await Promise.all(safeInternalLinks.slice(index, index + BATCH_SIZE).map(async (link) => {
      try {
        const response = await fetch(link, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(4_000), headers: { Accept: "text/html" } });
        if (response.body) await response.body.cancel();
        return { link, status: response.status };
      } catch {
        return { link, status: null };
      }
    }));
    for (const result of results) {
      if (result.status === null || result.status >= 400) allIssues.push(issue("warning", result.link.toString(), `Sampled internal link returned ${result.status ?? "no response"}.`, "Check that the destination route exists and responds successfully."));
      else if (result.status >= 300) allIssues.push(issue("warning", result.link.toString(), `Sampled internal link redirects with HTTP ${result.status}.`, "Review for unnecessary redirect chains."));
      else allIssues.push(issue("passed", result.link.toString(), "Sampled internal link responds successfully."));
    }
  }

  const sitemapResponse = await fetch(new URL("/sitemap.xml", origin), { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(5_000) }).catch(() => null);
  const sitemapUrl = new URL("/sitemap.xml", origin).toString();
  if (sitemapResponse?.ok) {
    const sitemapBody = (await sitemapResponse.text()).slice(0, 250_000);
    const validIndexShape = sitemapResponse.headers.get("content-type")?.includes("xml") && sitemapBody.includes("<sitemapindex") && sitemapBody.includes("</sitemapindex>");
    allIssues.push(validIndexShape
      ? issue("passed", sitemapUrl, "Sitemap index is reachable and has an XML sitemap-index envelope.")
      : issue("warning", sitemapUrl, "Sitemap index responded but its XML content type or envelope was not validated.", "Check the sitemap response content type and XML structure."));
  } else allIssues.push(issue("critical", sitemapUrl, "Sitemap index is unavailable.", "Check sitemap generation and production routing."));

  return NextResponse.json({
    auditedAt: new Date().toISOString(),
    sampledPages: pages.length,
    scope: "Limited production sample of up to 12 pages and 12 internal links; not a full-site crawl. Image alt text, mobile rendering, and complete redirect chains are not checked by this run.",
    pages,
    issues: allIssues,
  }, { headers: { "Cache-Control": "no-store" } });
}
