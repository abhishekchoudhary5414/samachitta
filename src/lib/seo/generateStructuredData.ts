import type { SeoLanding } from "@/data/seo/seoTopics";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { generateCanonical } from "./generateCanonical";

export type SeoCourseSummary = {
  title: string;
  slug: string;
  description: string;
  level: string;
  duration: string;
  sessionCount: number;
  deliveryType: string;
  price: number;
  originalPrice?: number;
  currency: string;
};

export function generateSeoLandingStructuredData(
  page: SeoLanding,
  path: string,
  courses: SeoCourseSummary[],
  lastModified?: Date,
) {
  const canonical = generateCanonical(path);
  return [
    {
      "@context": "https://schema.org",
      "@type": page.type === "learn" ? "Article" : "CollectionPage",
      "@id": `${canonical}#page`,
      name: page.title,
      headline: page.title,
      description: page.summary,
      url: canonical,
      ...(page.type === "learn" ? { articleBody: page.answer } : { about: { "@type": "Thing", name: page.category } }),
      ...(lastModified && page.type !== "learn" ? { dateModified: lastModified.toISOString().slice(0, 10) } : {}),
      ...(page.type === "learn" ? { author: { "@type": "Organization", name: SITE_NAME, url: SITE_URL } } : {}),
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Courses and learning", item: `${SITE_URL}/courses` },
        { "@type": "ListItem", position: 3, name: page.title, item: canonical },
      ],
    },
    ...(courses.length ? [{
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Published ${page.category} courses`,
      numberOfItems: courses.length,
      itemListElement: courses.map((course, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Course",
          name: course.title,
          description: course.description,
          url: `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`,
          provider: { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
          educationalLevel: course.level,
          timeRequired: course.duration,
          hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: course.duration },
          offers: { "@type": "Offer", url: `${SITE_URL}/courses/${encodeURIComponent(course.slug)}`, price: course.price.toFixed(2), priceCurrency: course.currency },
        },
      })),
    }] : []),
    ...(page.questions?.length ? [{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.questions.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      })),
    }] : []),
  ];
}
