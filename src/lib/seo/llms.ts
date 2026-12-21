import { prisma } from "@/lib/prisma";
import { SITE_DESCRIPTION, SITE_URL } from "./config";
import { seoLandings } from "@/data/seo/seoTopics";
import { getSeoLandingPath } from "@/lib/seo/generateSeoContent";

const stripHtml = (value: string) => value
  .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/gi, " ")
  .replace(/&amp;/gi, "&")
  .replace(/&lt;/gi, "<")
  .replace(/&gt;/gi, ">")
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/\s+/g, " ")
  .trim();

const publicFaqs = [
  ["What is SamaChitta?", "SamaChitta is an online wellness education platform offering beginner-friendly meditation and manifestation courses and guided sessions."],
  ["Do I need experience to start meditating?", "No. SamaChitta’s courses and sessions are beginner-friendly and introduce simple guided practices."],
  ["Are SamaChitta courses available online?", "Yes. SamaChitta’s courses are online and can be accessed by learners across the United States and other locations."],
  ["Is meditation a substitute for medical or mental health care?", "No. SamaChitta’s educational wellness content does not replace professional medical or mental health care."],
] as const;

export async function buildLlmsIndex(): Promise<string> {
  const [courses, categories, blogs, resources] = await Promise.all([
    prisma.course.findMany({ where: { isPublished: true, isArchived: false, noIndex: false }, select: { title: true, slug: true }, orderBy: { title: "asc" } }),
    prisma.courseCategory.findMany({ where: { isPublished: true, courses: { some: { isPublished: true, isArchived: false, noIndex: false } } }, select: { name: true, slug: true }, orderBy: { displayOrder: "asc" } }),
    prisma.blog.findMany({ where: { status: "PUBLISHED" }, select: { title: true, slug: true }, orderBy: { publishedAt: "desc" }, take: 100 }),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED", isIndexable: true, category: { isActive: true } }, select: { title: true, slug: true, shortDescription: true }, orderBy: { publishedAt: "desc" }, take: 150 }),
  ]);
  return [
    "# SamaChitta",
    `> ${SITE_DESCRIPTION}`,
    "",
    "SamaChitta provides online wellness education in meditation, mindfulness, manifestation and guided learning. Courses are accessed online; the city dataset describes discovery locations and does not imply a local office. Content is educational, does not promise health outcomes and does not replace professional care.",
    "",
    "## About",
    `- [About SamaChitta](${SITE_URL}/about)`,
    `- [Contact](${SITE_URL}/contact)`,
    "",
    "## Courses",
    `- [All online courses](${SITE_URL}/courses)`,
    "",
    "## Course categories",
    ...categories.map((category) => `- [${category.name}](${SITE_URL}/courses/${encodeURIComponent(category.slug)})`),
    "",
    "## Learning guides",
    ...seoLandings
      .filter((page) => page.type === "learn" && categories.some((category) => category.slug === page.category))
      .map((page) => `- [${page.title}](${SITE_URL}${getSeoLandingPath(page)})`),
    ...courses.map((course) => `- [${course.title}](${SITE_URL}/courses/${encodeURIComponent(course.slug)})`),
    "",
    "## Educational resources",
    `- [Guided meditations](${SITE_URL}/meditations)`,
    `- [Free resources library](${SITE_URL}/free-resources)`,
    `- [Mental wellness self-reflection](${SITE_URL}/assessment/mental-wellness)`,
    `- [SamaChitta articles](${SITE_URL}/blog)`,
    ...blogs.map((blog) => `- [${blog.title}](${SITE_URL}/blog/${encodeURIComponent(blog.slug)})`),
    ...resources.map((resource) => `- [${resource.title}](${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}) — ${resource.shortDescription}`),
    "",
    "## Frequently asked questions",
    ...publicFaqs.flatMap(([question, answer]) => [`### ${question}`, answer, ""]),
    "## Policies and support",
    `- [Privacy policy](${SITE_URL}/privacy-policy)`,
    `- [Terms and conditions](${SITE_URL}/terms)`,
    `- [Refund policy](${SITE_URL}/refund-policy)`,
    `- [Wellness disclaimer](${SITE_URL}/disclaimer)`,
    "",
    "## Optional",
    `- [Complete AI-readable public content](${SITE_URL}/llms-full.txt)`,
    "",
  ].join("\n");
}

export async function buildLlmsFull(): Promise<string> {
  const [courses, categories, blogs, resources] = await Promise.all([
    prisma.course.findMany({
      where: { isPublished: true, isArchived: false, noIndex: false },
      include: { category: { select: { name: true, slug: true } }, modules: { select: { title: true }, orderBy: { sortOrder: "asc" } } },
      orderBy: { title: "asc" },
    }),
    prisma.courseCategory.findMany({ where: { isPublished: true }, select: { name: true, slug: true, description: true, shortDescription: true } }),
    prisma.blog.findMany({ where: { status: "PUBLISHED" }, include: { category: { select: { name: true } }, author: { select: { name: true } } }, orderBy: { publishedAt: "desc" }, take: 100 }),
    prisma.freeResource.findMany({ where: { status: "PUBLISHED", isIndexable: true, category: { isActive: true } }, include: { category: { select: { name: true } } }, orderBy: { publishedAt: "desc" }, take: 150 }),
  ]);
  const sections = [
    "# SamaChitta — Public information",
    `> ${SITE_DESCRIPTION}`,
    "",
    "## Purpose and audience",
    "SamaChitta offers online wellness education and guided experiences focused on meditation, mindfulness, manifestation and breathwork. Course pages describe their actual delivery, requirements, duration and published price. Location discovery pages do not indicate physical offices. Wellness education is not medical or mental-health treatment.",
    "",
    "## Services",
    "Courses provide structured learning information and guided sessions. Where a course listing states a live or one-to-one format, that description reflects the information currently displayed on the public course page. Booking availability and scheduling details are presented in the booking flow and depend on current availability. The mental wellness assessment is a self-reflection tool, not a clinical diagnosis.",
    "",
    "## Public courses",
  ];
  sections.push("## Published course categories", "");
  for (const category of categories) {
    sections.push(
      `### ${category.name}`,
      `Canonical page: ${SITE_URL}/courses/${encodeURIComponent(category.slug)}`,
      category.shortDescription || category.description || "Published course category.",
      "",
    );
  }
  sections.push("## Educational guides", "");
  for (const page of seoLandings.filter((item) => item.type === "learn" && categories.some((category) => category.slug === item.category))) {
    sections.push(
      `### ${page.title}`,
      `Canonical page: ${SITE_URL}${getSeoLandingPath(page)}`,
      page.answer,
      page.questions?.length ? `Related questions: ${page.questions.map((item) => `${item.question} ${item.answer}`).join(" | ")}` : "",
      "",
    );
  }
  for (const course of courses) {
    const effectivePrice = course.discountPriceUsd !== null && course.discountPriceUsd < course.priceUsd ? course.discountPriceUsd : course.priceUsd;
    const faq = Array.isArray(course.faqs) ? course.faqs as Array<{ question?: string; answer?: string }> : [];
    sections.push(
      `### ${course.title}`,
      `Canonical page: ${course.canonicalUrl || `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`}`,
      `Category: ${course.category.name}. Level: ${course.level.toLowerCase()}. Duration: ${course.durationLabel}. Sessions: ${course.sessionCount}. Price: ${(effectivePrice / 100).toLocaleString("en-US", { style: "currency", currency: "USD" })}.`,
      course.subtitle ? `Summary: ${course.subtitle}` : "",
      `Description: ${stripHtml(course.description)}`,
      course.learningObjectives.length ? `Learning outcomes: ${course.learningObjectives.join("; ")}` : "",
      course.benefits.length ? `Benefits described by the course: ${course.benefits.join("; ")}` : "",
      course.modules.length ? `Curriculum overview: ${course.modules.map((module) => module.title).join("; ")}` : "",
      faq.length ? `Public FAQs: ${faq.map((item) => `${item.question || ""} ${item.answer || ""}`).join(" | ")}` : "",
      `Last updated: ${course.updatedAt.toISOString().slice(0, 10)}`,
      "",
    );
  }
  sections.push("## Public educational articles", "");
  for (const blog of blogs) {
    sections.push(
      `### ${blog.title}`,
      `Canonical page: ${blog.canonicalUrl || `${SITE_URL}/blog/${encodeURIComponent(blog.slug)}`}`,
      `Category: ${blog.category?.name || "General"}. Author: ${blog.author.name}. Published: ${blog.publishedAt?.toISOString().slice(0, 10) || "Date not listed"}. Updated: ${blog.updatedAt.toISOString().slice(0, 10)}.`,
      `Summary: ${blog.excerpt}`,
      `Article text: ${stripHtml(blog.content).slice(0, 12000)}`,
      "",
    );
  }
  sections.push("## Public free resources", "");
  for (const resource of resources) {
    sections.push(
      `### ${resource.title}`,
      `Canonical page: ${resource.canonicalUrl || `${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`}`,
      `Type: ${resource.resourceType}. Category: ${resource.category.name}. Published: ${resource.publishedAt?.toISOString().slice(0, 10) || "Date not listed"}. Updated: ${resource.updatedAt.toISOString().slice(0, 10)}.`,
      `Summary: ${resource.shortDescription}`,
      `Description: ${stripHtml(resource.detailedDescription).slice(0, 4000)}`,
      resource.benefits.length ? `Benefits listed: ${resource.benefits.join("; ")}` : "",
      `Source: ${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`,
      "",
    );
  }
  sections.push(
    "## Frequently asked questions",
    ...publicFaqs.flatMap(([question, answer]) => [`### ${question}`, answer, ""]),
    "## Policies and contact",
    `- [Contact SamaChitta](${SITE_URL}/contact)`,
    `- [Privacy policy](${SITE_URL}/privacy-policy)`,
    `- [Terms and conditions](${SITE_URL}/terms)`,
    `- [Refund policy](${SITE_URL}/refund-policy)`,
    `- [Wellness disclaimer](${SITE_URL}/disclaimer)`,
    "",
    `Content generated from currently published public records. Generated on ${new Date().toISOString()}.`,
  );
  return sections.filter(Boolean).join("\n");
}
