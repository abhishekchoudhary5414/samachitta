/**
 * Course SEO helpers: auto-generation, audit and JSON-LD.
 * Pure functions, so you can reuse them on the server (API route / sitemap)
 * to guarantee every saved course has valid SEO, even if the admin skips it.
 */

export const SITE_NAME = "YourBrand"; // TODO: set your real brand name
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
export const COURSE_PATH = "/courses"; // TODO: match your public route

export const LIMITS = {
  title: { min: 30, max: 60 },
  description: { min: 120, max: 160 },
  slugMax: 60,
  keywordsMax: 10,
} as const;

export interface SeoInput {
  title: string;
  slug: string;
  subtitle: string;
  description: string;
  categoryName?: string;
  levelLabel: string;
  /** dollars, not cents */
  price: number;
  discountPrice: number | null;
  sessionCount: number;
  durationLabel: string;
  totalMinutes: number;
  imageUrl: string;
  faqCount: number;
  faqs: { question: string; answer: string }[];
  lessonCount: number;
}

export interface SeoFields {
  title: string;
  description: string;
  keywords: string[];
  imageAlt: string;
  canonicalPath: string;
}

export type IssueLevel = "error" | "warn" | "pass";
export interface SeoIssue {
  level: IssueLevel;
  text: string;
}

/* ---------- text utils ---------- */

export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const trimAtWord = (text: string, max: number) => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return (space > 20 ? cut.slice(0, space) : cut.slice(0, max)).replace(/[\s,;:|–-]+$/, "");
};

const firstSentence = (text: string) => {
  const m = text.match(/^(.+?[.!?])(\s|$)/);
  return (m ? m[1] : text).trim();
};

const endSentence = (s: string) => (s ? s.replace(/[\s.]+$/, "") + "." : "");

export function formatMinutes(total: number): string {
  if (!total) return "";
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

const isoDuration = (total: number) => {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}`;
};

/* ---------- generation ---------- */

export function generateSeo(i: SeoInput): SeoFields {
  const t = i.title.trim();
  const cat = i.categoryName?.trim();

  const titleOptions = [
    cat ? `${t} | ${cat} Course | ${SITE_NAME}` : "",
    cat ? `${t} | ${cat} Course` : "",
    `${t} | ${SITE_NAME}`,
    t,
  ].filter(Boolean);
  const title = t
    ? titleOptions.find((o) => o.length <= LIMITS.title.max) ?? trimAtWord(t, LIMITS.title.max)
    : "";

  const lead = endSentence(i.subtitle.trim() || firstSentence(i.description.trim()));
  const facts =
    `${i.levelLabel} course` +
    (i.sessionCount ? ` with ${i.sessionCount} session${i.sessionCount > 1 ? "s" : ""}` : "") +
    (i.durationLabel.trim() ? ` over ${i.durationLabel.trim()}` : "") +
    ".";
  const cta = i.price > 0 ? "Enroll today." : "Free to join.";

  let description = "";
  if (lead) {
    const candidates = [`${lead} ${facts} ${cta}`, `${lead} ${facts}`, `${lead} ${cta}`, lead];
    description =
      candidates.find((c) => c.length >= LIMITS.description.min && c.length <= LIMITS.description.max) ??
      candidates.find((c) => c.length <= LIMITS.description.max) ??
      trimAtWord(candidates[0], LIMITS.description.max);
  }

  const kw = [t, cat ? `${cat} course` : "", cat ?? "", `${i.levelLabel} course`, "online course"]
    .map((k) => k.toLowerCase().trim())
    .filter(Boolean);

  return {
    title,
    description,
    keywords: Array.from(new Set(kw)).slice(0, 8),
    imageAlt: t ? `${t} course thumbnail` : "",
    canonicalPath: i.slug ? `${COURSE_PATH}/${i.slug}` : "",
  };
}

/* ---------- audit ---------- */

export function auditSeo(
  i: SeoInput,
  seo: SeoFields,
  opts: { noIndex: boolean; published: boolean }
): { issues: SeoIssue[]; score: number } {
  const issues: SeoIssue[] = [];
  const add = (level: IssueLevel, text: string) => issues.push({ level, text });
  const { title, description } = LIMITS;

  // Title
  if (!seo.title) add("error", "Meta title is empty.");
  else if (seo.title.length > title.max)
    add("error", `Meta title is ${seo.title.length} characters. Google cuts it off after about ${title.max}.`);
  else if (seo.title.length < title.min)
    add("warn", `Meta title is short (${seo.title.length}). Aim for ${title.min}–${title.max} characters.`);
  else add("pass", "Meta title length is good.");

  // Description
  if (!seo.description) add("error", "Meta description is empty. Google will pick random text from the page.");
  else if (seo.description.length > description.max)
    add("error", `Meta description is ${seo.description.length} characters. Keep it under ${description.max}.`);
  else if (seo.description.length < description.min)
    add("warn", `Meta description is short (${seo.description.length}). Aim for ${description.min}–${description.max}.`);
  else add("pass", "Meta description length is good.");

  if (seo.title && seo.description && seo.title.toLowerCase() === seo.description.toLowerCase())
    add("warn", "Title and description are identical.");

  // Slug
  if (!i.slug) add("error", "URL slug is empty.");
  else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(i.slug))
    add("error", "URL slug must be lowercase letters, numbers and single hyphens only.");
  else if (i.slug.length > LIMITS.slugMax) add("warn", `URL slug is long (${i.slug.length}). Keep it under ${LIMITS.slugMax}.`);
  else if (i.slug.split("-").length > 6) add("warn", "URL slug has more than 6 words. Shorter slugs rank and share better.");
  else add("pass", "URL slug is clean.");

  // Image
  if (!i.imageUrl) add("error", "No thumbnail. The generic placeholder will be used for Google Images and social shares.");
  else add("pass", "Thumbnail is set (used as the social share image).");
  if (i.imageUrl && !seo.imageAlt) add("error", "Thumbnail alt text is empty.");

  // Content depth
  if (i.description.trim().length < 300)
    add("warn", `Detailed description is thin (${i.description.trim().length} characters). 300+ helps ranking.`);
  else add("pass", "Detailed description has enough content.");
  if (i.lessonCount === 0) add("warn", "No curriculum added. Syllabus text is strong content for search.");
  else add("pass", `Curriculum has ${i.lessonCount} session${i.lessonCount > 1 ? "s" : ""}.`);
  if (i.faqs.filter((f) => f.question.trim() && f.answer.trim()).length === 0)
    add("warn", "No complete FAQs. FAQs can earn extra space in search results.");
  else add("pass", "FAQs will be output as FAQ structured data.");

  // Pricing / schema validity
  if (i.discountPrice !== null && i.discountPrice >= i.price)
    add("error", "Discount price must be lower than the original price, or the structured data price is wrong.");
  if (!i.categoryName) add("warn", "No category selected.");
  if (i.totalMinutes === 0) add("warn", "No session durations set. courseWorkload is left out of structured data.");
  else add("pass", `Total workload ${formatMinutes(i.totalMinutes)} is included in structured data.`);

  if (seo.keywords.length > LIMITS.keywordsMax) add("warn", `More than ${LIMITS.keywordsMax} keywords. Keep it focused.`);
  if (opts.noIndex && opts.published) add("error", "Course is published but set to noindex. Search engines will skip it.");

  const score = Math.max(
    0,
    100 - issues.filter((x) => x.level === "error").length * 15 - issues.filter((x) => x.level === "warn").length * 5
  );
  return { issues, score };
}

/* ---------- structured data ---------- */

export function buildJsonLd(i: SeoInput, seo: SeoFields): object[] {
  const url = `${SITE_URL}${seo.canonicalPath}`;
  const price = i.discountPrice ?? i.price;

  const course = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: i.title.trim(),
    description: seo.description,
    url,
    image: i.imageUrl || undefined,
    inLanguage: "en",
    educationalLevel: i.levelLabel,
    provider: { "@type": "Organization", name: SITE_NAME, sameAs: SITE_URL || undefined },
    offers: {
      "@type": "Offer",
      category: price > 0 ? "Paid" : "Free",
      price: price.toFixed(2),
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url,
    },
    hasCourseInstance: {
      "@type": "CourseInstance",
      courseMode: "online",
      courseWorkload: i.totalMinutes > 0 ? isoDuration(i.totalMinutes) : undefined,
    },
  };

  const faqs = i.faqs.filter((f) => f.question.trim() && f.answer.trim());
  const faqPage = faqs.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqs.map((f) => ({
          "@type": "Question",
          name: f.question.trim(),
          acceptedAnswer: { "@type": "Answer", text: f.answer.trim() },
        })),
      }
    : null;

  return JSON.parse(JSON.stringify(faqPage ? [course, faqPage] : [course]));
}