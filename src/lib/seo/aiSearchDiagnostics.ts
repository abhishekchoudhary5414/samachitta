import {
  AI_CRAWLERS,
  AI_PLATFORMS,
  type AiPlatformId,
} from "@/data/seo/aiCrawlers";
import { prisma } from "@/lib/prisma";
import { SITE_URL } from "@/lib/seo/config";
import { getCityLandingLocations, cityLandingPath } from "@/lib/city-landing";
import { isAllowedByRobots } from "./robotsParser";

type PublicResponse = {
  status: number | null;
  reachable: boolean;
  contentType: string | null;
  xRobotsTag: string | null;
  metaRobots: string | null;
  canonical: string | null;
  serverRendered: boolean;
  bodyText: string;
  lastModified: string | null;
};

const ALLOWED_HOSTS = new Set(["samachitta.com", "www.samachitta.com"]);
const MAX_HTML_BYTES = 500_000;

function productionOrigin(): URL | null {
  try {
    const origin = new URL(SITE_URL);
    if (
      origin.protocol !== "https:" ||
      !ALLOWED_HOSTS.has(origin.hostname) ||
      origin.username ||
      origin.password
    )
      return null;
    return new URL(`${origin.origin}/`);
  } catch {
    return null;
  }
}

function extract(html: string, expression: RegExp): string | null {
  return html.match(expression)?.[1]?.trim() || null;
}

async function getResponse(
  origin: URL,
  path: string,
  userAgent?: string,
): Promise<PublicResponse> {
  try {
    const response = await fetch(new URL(path, origin), {
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
      headers: {
        Accept: "text/html, application/xml, text/plain",
        ...(userAgent ? { "User-Agent": userAgent } : {}),
      },
    });
    const contentType = response.headers.get("content-type") || null;
    const xRobotsTag = response.headers.get("x-robots-tag");
    const bodyText =
      response.ok &&
      /(text\/html|text\/plain|\+xml|application\/xml)/i.test(contentType || "")
        ? (await response.text()).slice(0, MAX_HTML_BYTES)
        : "";
    const body = contentType?.includes("text/html") ? bodyText : "";
    const metaRobots =
      extract(
        body,
        /<meta\s+[^>]*name=["']robots["'][^>]*content=["']([^"']*)["'][^>]*>/i,
      ) ??
      extract(
        body,
        /<meta\s+[^>]*content=["']([^"']*)["'][^>]*name=["']robots["'][^>]*>/i,
      );
    const canonical =
      extract(
        body,
        /<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>/i,
      ) ??
      extract(
        body,
        /<link\s+[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i,
      );
    return {
      status: response.status,
      reachable: response.status >= 200 && response.status < 400,
      contentType,
      xRobotsTag,
      metaRobots,
      canonical,
      serverRendered: Boolean(
        body && /<h1(?:\s|>)/i.test(body) && /<main(?:\s|>)/i.test(body),
      ),
      bodyText,
      lastModified: response.headers.get("last-modified"),
    };
  } catch {
    return {
      status: null,
      reachable: false,
      contentType: null,
      xRobotsTag: null,
      metaRobots: null,
      canonical: null,
      serverRendered: false,
      bodyText: "",
      lastModified: null,
    };
  }
}

function agentForPlatform(platformId: AiPlatformId): string | null {
  if (platformId === "google-ai-overviews" || platformId === "gemini")
    return "Googlebot";
  return (
    AI_CRAWLERS.find(
      (crawler) =>
        crawler.platform === platformId && crawler.purpose === "search",
    )?.token ?? null
  );
}

function representativeAgentString(token: string): string {
  return `Mozilla/5.0 (compatible; ${token}/1.0; +https://samachitta.com/ai-search-diagnostic)`;
}

function pathResult(
  robotsText: string,
  token: string,
  path: string,
  response: PublicResponse,
) {
  const allowed = isAllowedByRobots(robotsText, token, path);
  const blockedByRobots = !allowed;
  const blockedByMeta = Boolean(
    response.metaRobots?.toLowerCase().includes("noindex") ||
    response.xRobotsTag?.toLowerCase().includes("noindex"),
  );
  return {
    path,
    robots: blockedByRobots ? "Blocked" : "Allowed",
    status: response.status,
    http: response.reachable ? "Accessible" : "Unreachable",
    metaRobots: response.metaRobots,
    xRobotsTag: response.xRobotsTag,
    canonical: response.canonical,
    serverRendered: response.serverRendered,
    indexDirective: blockedByMeta
      ? "noindex detected"
      : response.status === null
        ? "Not checked"
        : "No noindex detected",
    note: "Synthetic User-Agent diagnostic only; not evidence of this provider's crawler activity or indexing.",
  };
}

export async function runAiSearchDiagnostics() {
  const origin = productionOrigin();
  if (!origin)
    throw new Error(
      "Configured site URL is not the approved SamaChitta HTTPS production origin.",
    );

  const [
    robotsResponse,
    sitemapResponse,
    llmsResponse,
    llmsFullResponse,
    llmsAliasResponse,
    category,
  ] = await Promise.all([
    getResponse(origin, "/robots.txt"),
    getResponse(origin, "/sitemap.xml"),
    getResponse(origin, "/llms.txt"),
    getResponse(origin, "/llms-full.txt"),
    getResponse(origin, "/llms.full.txt"),
    prisma.courseCategory.findFirst({
      where: { isPublished: true },
      select: { slug: true, name: true },
    }),
  ]);
  const robotsFull = robotsResponse.bodyText.slice(0, 100_000);
  const [course, location] = await Promise.all([
    prisma.course.findFirst({
      where: {
        isPublished: true,
        isArchived: false,
        noIndex: false,
        category: { isPublished: true },
      },
      select: { slug: true, category: { select: { slug: true } } },
      orderBy: { updatedAt: "desc" },
    }),
    Promise.resolve(getCityLandingLocations()[0] ?? null),
  ]);
  const publicPaths = [
    "/",
    ...(category ? [`/courses/${encodeURIComponent(category.slug)}`] : []),
    ...(course ? [`/courses/${encodeURIComponent(course.slug)}`] : []),
    ...(category && location ? [cityLandingPath(category.slug, location)] : []),
  ];
  const pathLabels = ["homepage", "courseCategory", "course", "cityLanding"];
  const platforms = await Promise.all(
    AI_PLATFORMS.map(async (platform) => {
      const crawlerToken = agentForPlatform(platform.id);
      if (!crawlerToken)
        return {
          ...platform,
          crawler: null,
          status: "Not Measured",
          checks: [],
          note: "No dedicated HTTP crawler is documented for this product.",
        };
      const userAgent = representativeAgentString(crawlerToken);
      const responses = await Promise.all(
        publicPaths.map((path) => getResponse(origin, path, userAgent)),
      );
      const checks = responses.map((response, index) => ({
        type: pathLabels[index] || "publicPage",
        ...pathResult(robotsFull, crawlerToken, publicPaths[index], response),
      }));
      const policy = AI_CRAWLERS.filter(
        (crawler) =>
          crawler.platform ===
          (platform.id === "google-ai-overviews" || platform.id === "gemini"
            ? "google"
            : platform.id),
      );
      const mainCheck = checks[0];
      return {
        ...platform,
        crawler: crawlerToken,
        status: !robotsFull
          ? "Error"
          : !mainCheck?.http || mainCheck.http === "Unreachable"
            ? "Unreachable"
            : mainCheck.robots,
        checks,
        crawlerPolicy: policy.map(
          ({
            token,
            purpose,
            visibility,
            note,
            documentationUrl,
            ipVerification,
            ipVerificationUrl,
          }) => ({
            token,
            purpose,
            visibility,
            note,
            documentationUrl,
            ipVerification,
            ipVerificationUrl: ipVerificationUrl ?? null,
          }),
        ),
        actualCrawlerActivity: "Not Observed",
        actualIndexing: "Not Measured",
        diagnosticMode:
          "Simulated User-Agent request; never treated as proof of crawler identity, indexing, recommendation, or citation.",
      };
    }),
  );

  const categoryPath = category
    ? `/courses/${encodeURIComponent(category.slug)}`
    : null;
  const coursePath = course
    ? `/courses/${encodeURIComponent(course.slug)}`
    : null;
  const cityPath =
    category && location ? cityLandingPath(category.slug, location) : null;
  const robots = {
    status: robotsResponse.status,
    available: robotsResponse.reachable,
    sitemapReference: robotsFull.includes(`${origin.origin}/sitemap.xml`),
    rules: robotsFull
      .split(/\r?\n/)
      .filter((line) =>
        /^(user-agent|allow|disallow|sitemap|crawl-delay):/i.test(line.trim()),
      )
      .slice(0, 100),
  };
  const sitemap = {
    status: sitemapResponse.status,
    available: sitemapResponse.reachable,
    contentType: sitemapResponse.contentType,
    xmlValid: Boolean(
      sitemapResponse.contentType?.includes("xml") &&
      sitemapResponse.bodyText.includes("<sitemapindex") &&
      sitemapResponse.bodyText.includes("</sitemapindex>"),
    ),
    childFiles: [
      ...sitemapResponse.bodyText.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/gi),
    ].length,
  };
  const llmsTxt = {
    index: {
      status: llmsResponse.status,
      available: llmsResponse.reachable,
      contentType: llmsResponse.contentType,
      bytes: new TextEncoder().encode(llmsResponse.bodyText).byteLength,
      lastModified: llmsResponse.lastModified,
    },
    full: {
      status: llmsFullResponse.status,
      available: llmsFullResponse.reachable,
      contentType: llmsFullResponse.contentType,
      bytes: new TextEncoder().encode(llmsFullResponse.bodyText).byteLength,
      lastModified: llmsFullResponse.lastModified,
    },
    alternate: {
      status: llmsAliasResponse.status,
      available: llmsAliasResponse.reachable,
      contentType: llmsAliasResponse.contentType,
      bytes: new TextEncoder().encode(llmsAliasResponse.bodyText).byteLength,
      lastModified: llmsAliasResponse.lastModified,
    },
  };
  const trainingCrawlersAllowed =
    process.env.ALLOW_AI_TRAINING_CRAWLERS === "true";

  const checkedAt = new Date();
  await prisma.$transaction([
    prisma.aiSearchDiagnostic.create({
      data: {
        platform: "site",
        checkedAt,
        results: {
          robots,
          sitemap,
          llmsTxt,
          representativePaths: {
            homepage: "/",
            courseCategory: categoryPath,
            course: coursePath,
            cityLanding: cityPath,
          },
          trainingCrawlersAllowed,
        },
      },
    }),
    ...platforms.map((platform) =>
      prisma.aiSearchDiagnostic.create({
        data: { platform: platform.id, results: platform as never, checkedAt },
      }),
    ),
  ]);

  return {
    checkedAt: checkedAt.toISOString(),
    origin: origin.origin,
    representativePaths: {
      homepage: "/",
      courseCategory: categoryPath,
      course: coursePath,
      cityLanding: cityPath,
    },
    robots,
    sitemap,
    llmsTxt,
    trainingCrawlersAllowed,
    platforms,
    evidenceNote:
      "HTTP checks use synthetic User-Agent strings against fixed official-origin URLs. These checks show technical accessibility only. Search indexing and consumer-product citation data are not inferred.",
  };
}

export function isApprovedCrawlLogPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\"))
    return false;
  if (
    /^\/(admin|api|dashboard|coach|checkout|payment|login|register|reset-password|forgot-password)(\/|$)/i.test(
      path,
    )
  )
    return false;
  try {
    const url = new URL(path, SITE_URL);
    return url.origin === new URL(SITE_URL).origin;
  } catch {
    return false;
  }
}
