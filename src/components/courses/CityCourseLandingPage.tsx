import type { Metadata } from "next";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { notFound } from "next/navigation";
import { ArrowRight, CalendarDays, CheckCircle2, ChevronDown, Clock3, Globe2, MapPin, MonitorPlay } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { prisma } from "@/lib/prisma";
import { formatCoursePrice } from "@/lib/course-utils";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { seoIntents } from "@/data/seo/seoIntents";
import {
  cityLandingPath,
  findCityLandingLocation,
  getCityLandingCopy,
  getCityLandingFaqs,
  getCityLandingMetaDescription,
  getNearbyCityLocations,
} from "@/lib/city-landing";
import styles from "./CityCourseLandingPage.module.css";

const LEAVES = [
  ["leafDark", [[52, 92, 38], [100, 70, 48], [150, 94, 40], [100, 112, 44]]],
  ["leafMid", [[66, 74, 30], [122, 56, 34], [146, 108, 28], [62, 114, 26]]],
  ["leafLight", [[86, 48, 22], [52, 82, 16], [128, 84, 20], [104, 94, 15]]],
] as const;

/** Broadleaf tree drawn in a 200 x 220 box. */
function Tree() {
  return (
    <>
      <path className={styles.trunk} d="M88 220c10-32 10-60 6-84L62 108l5-4 30 20-3-48h8l4 40 30-30 6 4-34 40c-3 30 0 60 14 90-12-5-22-5-34 0Z" />
      {LEAVES.map(([tone, blobs]) => (
        <g key={tone} className={styles[tone]}>
          {blobs.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />)}
        </g>
      ))}
    </>
  );
}

function Scene({ id, meditator = false }: { id: string; meditator?: boolean }) {
  return (
    <svg className={styles.scene} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-hill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopLeaf} />
          <stop offset="1" className={styles.stopDeep} />
        </linearGradient>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className={styles.stopWater} />
          <stop offset="1" className={styles.stopWaterDeep} />
        </linearGradient>
      </defs>
      <path className={styles.farHill} d="M0 220C180 80 330 130 470 190S720 80 900 160s330-90 540 10v190H0Z" />
      <path fill={`url(#${id}-hill)`} d="M0 250c200-50 380-6 560 4s300-30 480-20 280-20 400 6v120H0Z" />
      {[[0, 60, 1.15], [215, 140, 0.65], [1055, 120, 0.75], [1215, 50, 1.2]].map(([x, y, scale]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g className={styles.sway}><Tree /></g>
        </g>
      ))}
      <path fill={`url(#${id}-water)`} d="M0 306c260-30 480 10 720-4s500-20 720 4v54H0Z" />
      <path className={styles.ripples} d="M130 336q40-8 80 0t80 0M620 344q40-6 80 0t80 0M1160 334q40-8 80 0t80 0" />

      {/* Deer */}
      <g transform="translate(430 292)">
        <path className={styles.legLine} d="M-28-42-32 0M-14-40-10 0M18-40 16 0M30-44 36 0" />
        <path className={styles.fur} d="M-42-58c10-20 50-14 70-12l12-36 16 2-6 40c-2 24-12 32-30 32h-38c-18 0-28-12-24-26Z" />
        <ellipse className={styles.fur} cx="54" cy="-108" rx="19" ry="11" transform="rotate(18 54 -108)" />
        <path className={styles.fur} d="m42-114-16-12 20 4ZM-40-60l-12-10 2 18Z" />
        <path className={styles.antler} d="M48-118c-8-14-6-24-14-32m12 16 14-14m-22 4-14-6m28 34c8-16 20-18 22-34m-10 16-8-12" />
        <path className={styles.belly} d="M-24-34q24 10 50-2-10 14-28 13t-22-11Z" />
        <circle className={styles.eye} cx="58" cy="-110" r="2" />
      </g>

      {/* Rabbit */}
      <g transform="translate(930 296)">
        <g className={styles.hop}>
          <path className={styles.rabbit} d="M-26 0c-6-26 14-38 34-28 2-10 10-14 18-10s10 16-2 21L14 0ZM12-32C2-54 4-64 10-62s10 16 9 30ZM22-33c2-24 10-32 14-28s-2 20-8 30Z" />
          <circle className={styles.belly} cx="-27" cy="-9" r="7" />
          <circle className={styles.eye} cx="24" cy="-26" r="2" />
        </g>
      </g>

      {/* Swan */}
      <g transform="translate(1035 328)">
        <g className={styles.float}>
          <path className={styles.swan} d="M-40-8-52-24l22 6c16-8 34-6 42 2 12-6 6-20 0-30s0-22 12-20 12 14 4 14-8 0-4 8c10 14 14 30 0 42-12 8-52 8-64-10Z" />
          <path className={styles.beak} d="m25-48 14 6-14 3Z" />
          <circle className={styles.eye} cx="20" cy="-48" r="1.8" />
        </g>
      </g>

      {/* Butterflies */}
      {[[555, 170], [870, 140]].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path className={styles.butterfly} d="M0 0C-14-18-24-8-12 2-22 12-8 16 0 3 8 16 22 12 12 2 24-8 14-18 0 0Z" />
        </g>
      ))}

      {meditator && (
        <g transform="translate(720 292)">
          <g className={styles.aura}><circle cy="-60" r="70" /><circle cy="-60" r="98" /></g>
          <ellipse className={styles.rock} cy="8" rx="100" ry="20" />
          <path className={styles.robe} d="M-18-78c-15 6-20 24-21 52h78c-1-28-6-46-21-52-10 6-25 6-36 0Z" />
          <path className={styles.legs} d="M-68 0c4-28 40-26 68-20 28-6 64-8 68 20-20 14-48 8-68 2-20 6-48 12-68-2Z" />
          <path className={styles.arm} d="M-25-68c-18 14-20 34-30 54l24-2M25-68c18 14 20 34 30 54l-24-2" />
          <circle className={styles.skin} cy="-99" r="16" />
          <path className={styles.hair} d="M-16-99c-4-30 36-30 32 0-4-4-8-10-9-14-6 8-14 12-23 14Z" />
          <path className={styles.face} d="M-9-98q4 3 7 0M2-98q4 3 7 0M-4-90q4 3 8 0" />
        </g>
      )}
    </svg>
  );
}

function Sky() {
  return (
    <svg className={styles.sky} viewBox="0 0 1440 320" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
      <circle className={styles.sunGlow} cx="1110" cy="90" r="76" />
      <circle className={styles.sun} cx="1110" cy="90" r="38" />
      <g className={styles.clouds}>
        <path d="M150 112c-30 0-30-34 4-34 2-30 46-40 62-14 26-18 56 2 48 24 34-2 34 24 4 24Z" />
        <path d="M820 70c-22 0-22-26 4-26 4-24 38-28 48-8 22-10 42 6 34 18 24 0 24 16 2 16Z" />
      </g>
      <path className={styles.birds} d="M960 140q10-10 20 0 10-10 20 0M1010 116q7-7 14 0 7-7 14 0M925 118q6-6 12 0 6-6 12 0" />
      <g className={styles.leaves}>
        <path d="M320 20q22 2 20 24-22-2-20-24Z" />
        <path d="M690 0q18 2 16 20-18-2-16-20Z" />
        <path d="M1310 40q22 2 20 24-22-2-20-24Z" />
      </g>
    </svg>
  );
}

export type CityPageProps = {
  params: Promise<{ slug: string; country: string; state: string; city: string }>;
};

const getPublishedCategory = unstable_cache(async (slug: string) => {
  return prisma.courseCategory.findFirst({ where: { slug, isPublished: true } });
}, ["city-landing-active-category"], { revalidate: 300, tags: ["city-landing-categories"] });

const getPublishedCourses = unstable_cache(async (categoryId: string) =>
  prisma.course.findMany({
    where: { categoryId, isPublished: true, isArchived: false, noIndex: false },
    orderBy: { createdAt: "desc" },
  }),
  ["city-landing-published-courses"],
  { revalidate: 300 },
);

const LEVELS: Record<string, string> = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" };

function mapDbCourse(course: Awaited<ReturnType<typeof getPublishedCourses>>[number]) {
  const hasDiscount = course.discountPriceUsd !== null && course.discountPriceUsd < course.priceUsd;
  const cents = hasDiscount ? (course.discountPriceUsd as number) : course.priceUsd;
  return {
    id: course.id,
    title: course.title,
    slug: course.slug,
    summary: course.subtitle || course.description.slice(0, 180),
    level: LEVELS[course.level] || "Beginner",
    format: course.deliveryType.toLowerCase().includes("self") ? "Self-paced" : "Live",
    duration: course.durationLabel,
    sessions: course.sessionCount,
    enrollmentOpen: course.enrollmentOpen,
    amount: cents / 100,
    priceType: cents === 0 ? ("free" as const) : ("one-time" as const),
    originalAmount: hasDiscount ? course.priceUsd / 100 : null,
    discount: hasDiscount ? Math.round(((course.priceUsd - cents) / course.priceUsd) * 100) : 0,
  };
}

async function resolveCityPage(params: Awaited<CityPageProps["params"]>) {
  const location = findCityLandingLocation(params.country, params.state, params.city);
  if (!location) return null;
  const category = await getPublishedCategory(params.slug);
  if (!category) return null;
  return {
    location,
    category,
    content: getCityLandingCopy(params.slug, location, category.name, category.shortDescription || category.description || undefined),
  };
}

export async function generateCityMetadata({ params }: CityPageProps): Promise<Metadata> {
  const routeParams = await params;
  const resolved = await resolveCityPage(routeParams);
  if (!resolved) notFound();

  const { location, category, content } = resolved;
  const canonical = `${SITE_URL}${cityLandingPath(routeParams.slug, location)}`;
  const title = `Online ${content.categoryName} Courses in ${location.city} | ${SITE_NAME}`;
  const description = getCityLandingMetaDescription(routeParams.slug, location, category.name);
  // Social share preview only; nothing here is rendered on the page.
  const image = new URL(category.imageUrl || "/images/og-image.png", SITE_URL).toString();
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: canonical,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: `${content.categoryName} courses online` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const HOW_IT_WORKS = [
  "Explore the available courses and compare their published details.",
  "Select a program that fits your interests, level and schedule.",
  "Create an account and complete enrollment through checkout.",
  "Sign in to your student dashboard to access your course.",
  "Follow the course and attend any scheduled online sessions included with your program.",
];

export default async function CityCourseLandingPage({ params }: CityPageProps) {
  const routeParams = await params;
  const resolved = await resolveCityPage(routeParams);
  if (!resolved) notFound();

  const { location, category, content } = resolved;
  const courses = (await getPublishedCourses(category.id)).map(mapDbCourse);
  const faqs = getCityLandingFaqs(content.categoryName, location, courses.map((c) => formatCoursePrice(c.amount, c.priceType)));
  const nearbyCities = getNearbyCityLocations(location);
  const guides = seoIntents.filter((intent) => intent.category === category.slug).slice(0, 4);
  const categoryHref = `/courses/${category.slug}`;
  const canonical = `${SITE_URL}${cityLandingPath(category.slug, location)}`;
  const name = content.categoryName.toLowerCase();
  const organization = { "@id": `${SITE_URL}/#organization` };
  const crumbs = [
    ["Home", SITE_URL],
    ["Courses", `${SITE_URL}/courses`],
    [category.name, `${SITE_URL}${categoryHref}`],
    [location.city, canonical],
  ];

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      "@id": `${canonical}#webpage`,
      name: content.title,
      description: content.description,
      url: canonical,
      inLanguage: "en",
      publisher: organization,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: courses.length,
        itemListElement: courses.map((course, index) => {
          const url = `${SITE_URL}/courses/${course.slug}`;
          return {
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "Course",
              name: course.title,
              description: course.summary,
              url,
              provider: organization,
              educationalLevel: course.level,
              timeRequired: course.duration,
              offers: {
                "@type": "Offer",
                url,
                price: course.amount.toFixed(2),
                priceCurrency: "USD",
                availability: `https://schema.org/${course.enrollmentOpen ? "InStock" : "OutOfStock"}`,
              },
            },
          };
        }),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map(([label, item], index) => ({ "@type": "ListItem", position: index + 1, name: label, item })),
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      ...organization,
      name: SITE_NAME,
      url: SITE_URL,
      description: "Online wellness education, meditation and mindfulness courses from SamaChitta.",
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((faq) => ({ "@type": "Question", name: faq.question, acceptedAnswer: { "@type": "Answer", text: faq.answer } })),
    },
  ];

  return (
    <>
      <JsonLd data={structuredData} />
      <PageBreadcrumb items={[
        { label: "Courses", href: "/courses" },
        { label: category.name, href: categoryHref },
        { label: `${location.city}, ${location.state}` },
      ]} />

      <header className={styles.hero}>
        <Sky />
        <div className={`container ${styles.heroInner}`}>
          <p className={styles.badge}><Globe2 size={16} aria-hidden="true" />Online learning, wherever you are</p>
          <h1>{content.title}</h1>
          <p className={styles.lede}>{content.description}</p>
          <p className={styles.badge}><MapPin size={16} aria-hidden="true" />{location.city}, {location.state}, {location.country}</p>
          <div className={styles.actions}>
            <Link className="btnPrimary" href="/courses">Explore courses <ArrowRight size={17} aria-hidden="true" /></Link>
            <Link className="btnSecondary" href="/contact">Ask about online sessions</Link>
          </div>
          <p className={styles.note}>SamaChitta provides online services. This page does not represent a local office or meditation center.</p>
        </div>
        <Scene id="hero" meditator />
      </header>

      <section className="section" id="available-courses" aria-labelledby="courses-heading">
        <div className="container">
          <h2 className={styles.title} id="courses-heading">Available {content.categoryName} courses</h2>
          {courses.length ? (
            <ul className={styles.courses}>
              {courses.map((course) => (
                <li className={styles.course} key={course.id}>
                  <div className={styles.cover}>
                    <svg viewBox="0 0 200 220" aria-hidden="true" focusable="false"><Tree /></svg>
                    <span className={styles.level}>{course.level}</span>
                    {course.discount > 0 && <span className={styles.save}>Save {course.discount}%</span>}
                  </div>
                  <div className={styles.info}>
                    <h3><Link href={`/courses/${course.slug}`}>{course.title}</Link></h3>
                    <p>{course.summary}</p>
                    <ul className={styles.chips}>
                      <li><Clock3 size={15} aria-hidden="true" />{course.duration}</li>
                      <li><CalendarDays size={15} aria-hidden="true" />Sessions: {course.sessions}</li>
                      <li><MonitorPlay size={15} aria-hidden="true" />{course.format}</li>
                    </ul>
                  </div>
                  <p className={styles.price}>
                    <strong>{formatCoursePrice(course.amount, course.priceType)}</strong>
                    {course.originalAmount !== null && (
                      <del aria-label={`Original price ${formatCoursePrice(course.originalAmount, "one-time")}`}>{formatCoursePrice(course.originalAmount, "one-time")}</del>
                    )}
                    <Link href={`/courses/${encodeURIComponent(course.slug)}`} className={styles.enrollButton}>
                      View Course <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p>There are no published courses in this category at the moment. Please check back later or contact SamaChitta.</p>
          )}
        </div>
      </section>

      <section className={`section ${styles.soft}`}>
        <div className="container">
          <h2 className={styles.title}>What is {name}?</h2>
          <p className={styles.intro}>{content.definition}</p>
          <ul className={styles.benefits}>
            {content.benefits.map((benefit) => <li key={benefit}><CheckCircle2 size={21} aria-hidden="true" />{benefit}</li>)}
          </ul>
          {content.localizedContent && (
            <>
              <h3>Local learning information for {location.city}</h3>
              <p>{content.localizedContent}</p>
            </>
          )}
          {content.localizedServiceInformation && <p>{content.localizedServiceInformation}</p>}
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className={styles.title}>How to choose an online {name} course in {location.city}</h2>
          <p className={styles.intro}>Compare level, duration, session count, format, requirements and current price. No single course is best for every learner.</p>
          {courses.some((c) => c.level === "Beginner") && <p className={styles.intro}>Beginner-level options are listed. Check each course page for prerequisites and delivery format.</p>}
          {guides.length > 0 && (
            <ul className={styles.pills} aria-label={`Related ${content.categoryName} learning guides`}>
              {guides.map((intent) => <li key={intent.slug}><Link href={`${categoryHref}/${intent.slug}`}>{intent.title}</Link></li>)}
            </ul>
          )}
        </div>
      </section>

      <section className={`section ${styles.soft}`}>
        <div className="container">
          <h2 className={styles.title}>Join from your own location</h2>
          <p className={styles.intro}>Courses are accessed online, so residents of {location.city} can learn remotely. There is no claim of an in-person location in {location.city}.</p>
          <dl className={styles.facts}>
            <div><dt>Service format</dt><dd>Online course access</dd></div>
            <div><dt>City time zone</dt><dd>{location.timeZone || "Not supplied in the city source"}</dd></div>
            <div><dt>Session timings</dt><dd>Check the schedule shown with the relevant course; city-specific times are not supplied here.</dd></div>
            <div><dt>Pricing</dt><dd>Shown in USD. Checkout may offer other currencies and confirms the amount before payment.</dd></div>
          </dl>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <h2 className={styles.title}>How online enrollment works</h2>
          <ol className={styles.steps}>{HOW_IT_WORKS.map((step) => <li key={step}>{step}</li>)}</ol>
        </div>
      </section>

      <section className={`section ${styles.soft}`}>
        <div className="container">
          <h2 className={styles.title}>Questions about online {name} courses in {location.city}</h2>
          <div className={styles.faqs}>
            {faqs.map((faq) => (
              <details className={styles.faq} key={faq.question}>
                <summary>{faq.question}<ChevronDown size={18} aria-hidden="true" /></summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {nearbyCities.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className={styles.title}>Online {content.categoryName} courses across {location.state}</h2>
            <p className={styles.intro}>Other locations in the same state. SamaChitta’s services remain online.</p>
            <ul className={styles.pills}>
              {nearbyCities.map((nearby) => (
                <li key={`${nearby.countrySlug}/${nearby.stateSlug}/${nearby.citySlug}`}>
                  <Link href={cityLandingPath(category.slug, nearby)}>{nearby.city}</Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className={styles.cta}>
        <div className="container">
          <h2>{content.finalHeading}</h2>
          <p>Explore the published online programs and choose a course based on its format, level and details.</p>
          <div className={styles.actions}>
            <Link className="btnPrimary" href="/courses">Explore courses <ArrowRight size={17} aria-hidden="true" /></Link>
            <Link className="btnSecondary" href="/contact">Contact SamaChitta</Link>
          </div>
        </div>
        <Scene id="footer" />
      </section>
    </>
  );
}