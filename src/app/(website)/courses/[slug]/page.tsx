import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { Course, CourseCategory } from "@/types/course";
import {
    ArrowRight,
  BarChart,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Flower2,
  Globe,
  Heart,
  HeartHandshake,
  Leaf,
  ListChecks,
  Lock,
  Radio,
  Sprout,
  Sun,
  Tag,
  Users,
  Wind,
  type LucideIcon,
} from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";
import { SITE_URL } from "@/lib/seo/config";
import { ogImageUrl } from "@/lib/seo/metadata";
import MeditationCategoryPage from "@/components/courses/MeditationCategoryPage";
import CourseCard from "@/components/courses/CourseCard";
import CourseCheckoutLink from "@/components/courses/CourseCheckoutLink";
import EnrollButton, { BreathingGuide, CourseNav, CourseFloating } from "./EnrollButton";
import { HeroLandscape, HeroSky, LotusEmblem, Meadow } from "./CourseScenes";
import styles from "./courseDetail.module.css";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ slug: string }> };

const BENEFIT_ICONS: LucideIcon[] = [Sprout, Sun, Wind, Heart, Flower2, Leaf];

const LEVELS: Record<string, Course["level"]> = {
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
};

function mapDbCategory(c: {
  name: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  imageUrl: string | null;
  isFeatured: boolean;
}): CourseCategory {
  return {
    id: c.slug,
    name: c.name,
    slug: c.slug,
    tagline: c.isFeatured ? "Featured Path" : "Learning Path",
    description: c.shortDescription || c.description || "",
    image: c.imageUrl || "/images/course-placeholder.jpg",
    icon: "Sparkles",
    topics: [],
    seo: { metaTitle: c.name, metaDescription: c.shortDescription || "" },
  };
}

function mapDbCourse(c: {
  id: string;
  slug: string;
  title: string;
  categoryId: string;
  subtitle: string | null;
  description: string | null;
  priceUsd: number;
  discountPriceUsd: number | null;
  sessionCount: number;
  durationLabel: string;
  level: string;
  imageUrl: string | null;
  isPublished: boolean;
  learningObjectives: string[];
  benefits: string[];
  whoShouldEnroll: string[];
  requirements: string[];
  faqs: unknown;
  createdAt: Date;
  updatedAt: Date;
  category?: { slug: string } | null;
  modules?: Array<{
    id: string;
    title: string;
    lessons: Array<{
      id: string;
      title: string;
      description: string | null;
      durationMinutes: number;
    }>;
  }>;
}): Course {
  const hasDiscount = c.discountPriceUsd !== null && c.discountPriceUsd < c.priceUsd;
  const effectiveCents = hasDiscount ? (c.discountPriceUsd as number) : c.priceUsd;

  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    category: c.category?.slug || c.categoryId,
    subcategory: "",
    level: LEVELS[c.level] || "Beginner",
    duration: c.durationLabel || "Flexible",
    shortDescription: c.subtitle || "",
    description: c.description || "",
    thumbnail: c.imageUrl || "/images/course-placeholder.jpg",
    format: "Live",
    instructor: { name: "SamaChitta", designation: "", bio: "", image: "/logo/logo.svg" },
    language: "English",
    totalLessons: c.sessionCount,
    accessType: "lifetime",
    features: [],
    pricing: {
      type: effectiveCents === 0 ? "free" : "one-time",
      amount: effectiveCents / 100,
      currency: "USD",
      ...(hasDiscount && {
        originalAmount: c.priceUsd / 100,
        discount: Math.round(((c.priceUsd - effectiveCents) / c.priceUsd) * 100),
      }),
    },
    isFeatured: false,
    isPopular: false,
    isPublished: c.isPublished,
    modules: (c.modules || []).map((m, idx) => ({
      id: m.id,
      moduleNumber: idx + 1,
      title: m.title,
      description: "",
      lessons: m.lessons.map((l, lIdx) => ({
        id: l.id,
        lessonNumber: lIdx + 1,
        title: l.title,
        type: "video" as const,
        duration: `${l.durationMinutes} min`,
        description: l.description || "",
        isPreview: false,
      })),
    })),
    learningOutcomes: c.learningObjectives,
    benefits: c.benefits.map((b) => ({ title: b, description: "" })),
    audience: c.whoShouldEnroll,
    requirements: c.requirements,
    faqs: Array.isArray(c.faqs)
      ? (c.faqs as Array<{ question: string; answer: string }>)
      : [],
    seo: { metaTitle: c.title, metaDescription: c.subtitle || "", keywords: [] },
    createdAt: c.createdAt.toISOString(),
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const dbCat = await prisma.courseCategory.findUnique({ where: { slug } });
  if (dbCat) {
    if (!dbCat.isPublished) return { title: "Course category unavailable", robots: { index: false, follow: false } };
    const title = dbCat.seoTitle || dbCat.name;
    const description = dbCat.seoDescription || dbCat.shortDescription || dbCat.description || `Explore ${dbCat.name} courses from SamaChitta.`;
    const canonical = `${SITE_URL}/courses/${dbCat.slug}`;
    const image = ogImageUrl(title, description, dbCat.imageUrl);
    return { title, description, alternates: { canonical }, openGraph: { type: "website", url: canonical, title, description, images: [{ url: image, width: 1200, height: 630, alt: title }] }, twitter: { card: "summary_large_image", title, description, images: [image] } };
  }
  const dbCourse = await prisma.course.findUnique({ where: { slug }, include: { category: { select: { name: true } } } });
  if (!dbCourse || !dbCourse.isPublished || dbCourse.isArchived) {
    return { title: "Course unavailable", robots: { index: false, follow: false } };
  }
  const title = dbCourse.metaTitle || dbCourse.title;
  const description = dbCourse.metaDescription || dbCourse.subtitle || dbCourse.description.slice(0, 155);
  const canonical = dbCourse.canonicalUrl || `${SITE_URL}/courses/${dbCourse.slug}`;
  const image = ogImageUrl(title, `${dbCourse.category.name} · ${dbCourse.durationLabel}`, dbCourse.ogImage || dbCourse.imageUrl);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: dbCourse.noIndex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { type: "website", url: canonical, title, description, images: [{ url: image, width: 1200, height: 630, alt: `${title} course` }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** A titled list: ruled rows with check marks, or pill chips. */
function ListBlock({
  id,
  title,
  items,
  icon: Icon,
  chips = false,
}: {
  id?: string;
  title: string;
  items?: string[];
  icon: LucideIcon;
  chips?: boolean;
}) {
  if (!items?.length) return null;

  return (
    <div id={id} className={styles.block}>
      <h2 className={styles.sectionHeading}>{title}</h2>
      <ul className={chips ? styles.chips : styles.rows}>
        {items.map((item) => (
          <li key={item}>
            <Icon size={chips ? 16 : 18} className={styles.listIcon} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default async function CourseDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const dbCat = await prisma.courseCategory.findUnique({ where: { slug } });

  if (dbCat) {
    if (!dbCat.isPublished) notFound();
    const catCourses = await prisma.course.findMany({
      where: { categoryId: dbCat.id, isPublished: true, isArchived: false, noIndex: false },
      include: { category: true },
      orderBy: { createdAt: "desc" },
    });
    return (
      <MeditationCategoryPage
        category={mapDbCategory(dbCat)}
        courses={catCourses.map(mapDbCourse)}
      />
    );
  }

  const dbCourse = await prisma.course.findUnique({
    where: { slug },
    include: {
      category: true,
      modules: {
        orderBy: { sortOrder: "asc" },
        include: { lessons: { orderBy: { sortOrder: "asc" } } },
      },
    },
  });

  if (!dbCourse || !dbCourse.isPublished || dbCourse.isArchived) {
    notFound();
  }

  const session = await getSession();
  const [enrollment, dbRelated] = await Promise.all([
    session
      ? prisma.enrollment.findUnique({
          where: { userId_courseId: { userId: session.userId, courseId: dbCourse.id } },
          select: { id: true },
        })
      : null,
    prisma.course.findMany({
      where: { isPublished: true, id: { not: dbCourse.id }, categoryId: dbCourse.categoryId },
      include: { category: true },
      take: 3,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const course = mapDbCourse(dbCourse);
  const relatedCourses = dbRelated.map(mapDbCourse);
  const categoryName = dbCourse.category?.name || "Meditation";
  const paragraphs = course.description.split(/\n+/).filter(Boolean);
  const hasPlan = course.modules.length > 0;

  const { amount, type, originalAmount, discount } = course.pricing;
  const priceLabel = formatCoursePrice(amount, type);

  const facts = [
    { icon: Clock, label: course.duration },
    { icon: CalendarDays, label: `${course.totalLessons} live sessions` },
    { icon: BarChart, label: course.level },
    { icon: Globe, label: course.language },
  ];

  const highlights = [
    { icon: Radio, title: "Live, not recorded", text: "Every session happens in real time with you." },
    { icon: HeartHandshake, title: "One-to-one", text: "Personal attention, paced around you." },
    { icon: ListChecks, title: `${course.totalLessons} guided sessions`, text: "A clear path from first session to last." },
  ];

  const jumpLinks = [
    { id: "about", label: "Overview", show: true },
    { id: "learn", label: "What You’ll Learn", show: Boolean(course.learningOutcomes?.length) },
    { id: "plan", label: "Session Plan", show: hasPlan },
    { id: "benefits", label: "How It Helps", show: Boolean(course.benefits?.length) },
    { id: "audience", label: "Who It’s For", show: Boolean(course.audience?.length) },
    { id: "faq", label: "FAQs", show: course.faqs.length > 0 },
  ]
    .filter((link) => link.show)
    .map(({ id, label }) => ({ id, label }));

  const courseJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    url: `${SITE_URL}/courses/${course.slug}`,
    image: course.thumbnail,
    provider: { "@type": "Organization", name: "SamaChitta", url: SITE_URL },
    offers: { "@type": "Offer", url: `${SITE_URL}/courses/${course.slug}`, price: amount.toFixed(2), priceCurrency: "USD", availability: dbCourse.enrollmentOpen ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" },
    educationalLevel: course.level,
    teaches: course.learningOutcomes,
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseWorkload: course.duration, instructor: { "@type": "Organization", name: "SamaChitta" } },
    coursePrerequisites: course.requirements.length ? course.requirements.join("; ") : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(courseJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <CourseFloating title={course.title} priceLabel={priceLabel} courseSlug={course.slug} />

      {/* ---------- Hero ---------- */}
      <section className={styles.hero}>
        <HeroSky />

        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroText}>
            <div className={styles.badges}>
              <span className={styles.livePill}>
                <span className={styles.liveDot} aria-hidden="true" />
                Live one-to-one sessions
              </span>
              <span className={styles.eyebrow}>
                <Leaf size={15} aria-hidden="true" />
                {categoryName}
              </span>
            </div>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.subtitle}>{course.shortDescription}</p>

            <ul className={styles.facts}>
              {facts.map(({ icon: Icon, label }) => (
                <li key={label}>
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>

            <div className={styles.heroActions}>
              <BreathingGuide />
            </div>
          </div>

          <div id="enroll" className={styles.booking}>
        <div className={styles.cover}>
          {course.thumbnail ? (
            <Image
              src={course.thumbnail}
              alt={course.title}
              fill
              priority
              sizes="(max-width: 900px) 90vw, 26rem"
              className={styles.coverImg}
            />
          ) : (
            <LotusEmblem />
          )}
          <div className={styles.coverMeta}>
            <span className={styles.coverBadge}>
              <Radio size={14} aria-hidden="true" />
              {course.totalLessons} live sessions
            </span>
            {discount ? (
              <span className={styles.saveRibbon}>
                <Tag size={14} aria-hidden="true" />
                Save {discount}%
              </span>
            ) : null}
          </div>
        </div>

        <div className={styles.bookingBody}>
          <span className={styles.priceLabel}>Price (USD)</span>
          <div className={styles.priceRow}>
            <span className={styles.price}>{priceLabel}</span>
            {originalAmount ? (
              <s className={styles.oldPrice} aria-label={`Original price ${formatCoursePrice(originalAmount)}`}>
                {formatCoursePrice(originalAmount)}
              </s>
            ) : null}
          </div>
          <EnrollButton isEnrolled={Boolean(enrollment)} courseSlug={course.slug} />

          <ul className={styles.assurances}>
            <li>
              <Radio size={16} aria-hidden="true" />
              Live one-to-one sessions
            </li>
            <li>
              <Lock size={16} aria-hidden="true" />
              Secure checkout
            </li>
          </ul>
        </div>
      </div>
        </div>

        <HeroLandscape />
      </section>

      <div className={styles.tabs}>
        <div className="container">
          <CourseNav links={jumpLinks} />
        </div>
      </div>

      {/* ---------- Content ---------- */}
      <section className="section">
        <div className={`container ${styles.content}`}>
        <div id="about" className={styles.anchor}>
          <h2 className={styles.sectionHeading}>About This Course</h2>
          {paragraphs.map((p) => (
            <p key={p} className={styles.description}>
              {p}
            </p>
          ))}
          <ul className={styles.highlights}>
            {highlights.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <span className={styles.highlightIcon} aria-hidden="true">
                  <Icon size={22} />
                </span>
                <span>
                  <strong>{title}</strong>
                  {text}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <ListBlock id="learn" title="What You’ll Learn" items={course.learningOutcomes} icon={Check} />

        {hasPlan && (
          <div id="plan" className={styles.block}>
            <h2 className={styles.sectionHeading}>Your Session Plan</h2>
            <ol className={styles.plan}>
              {course.modules.map((m, i) => (
                <li key={`${m.title}-${i}`}>
                  <details className={styles.session} open={i === 0}>
                    <summary>
                      <span className={styles.sessionNum} aria-hidden="true">
                        {i + 1}
                      </span>
                      <span className={styles.sessionTitle}>
                        {m.title}
                        <small>{m.lessons.length} topics</small>
                      </span>
                      <ChevronDown size={20} className={styles.chev} aria-hidden="true" />
                    </summary>
                    <ul className={styles.topics}>
                      {m.lessons.map((l, lessonIndex) => (
                        <li key={`${l.title}-${lessonIndex}`}>
                          <span>
                            {l.title}
                            {l.description && <small>{l.description}</small>}
                          </span>
                          <span className={styles.topicTime}>
                            <Clock size={14} aria-hidden="true" />
                            {l.duration}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </details>
                </li>
              ))}
            </ol>
          </div>
        )}

        {Boolean(course.benefits?.length) && (
          <div id="benefits" className={styles.block}>
            <h2 className={styles.sectionHeading}>How This Course Helps You</h2>
            <div className={styles.benefits}>
              {course.benefits?.map((b, i) => {
                const Icon = BENEFIT_ICONS[i % BENEFIT_ICONS.length];
                return (
                  <div key={b.title} className={styles.benefit}>
                    <span className={styles.benefitIcon} aria-hidden="true">
                      <Icon size={22} />
                    </span>
                    <h3>{b.title}</h3>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <ListBlock id="audience" title="Who Is This Course For?" items={course.audience} icon={Users} chips />
        <ListBlock title="Requirements" items={course.requirements} icon={Check} />

        {course.faqs.length > 0 && (
          <div id="faq" className={styles.block}>
            <h2 className={styles.sectionHeading}>Frequently Asked Questions</h2>
            <div className={styles.faq}>
              {course.faqs.map((f) => (
                <details key={f.question} className={styles.faqItem}>
                  <summary>
                    <span className={styles.sessionTitle}>{f.question}</span>
                    <ChevronDown size={20} className={styles.chev} aria-hidden="true" />
                  </summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </div>
        )}
        </div>
      </section>

      {relatedCourses.length > 0 && (
        <section className="section sectionLight">
          <div className="container">
            <div className="sectionHeader">
              <span className="sectionEyebrow">Keep Exploring</span>
              <h2 className="sectionTitle">Related Meditation Courses</h2>
            </div>
            <div className={styles.related}>
              {relatedCourses.map((rel) => (
                <CourseCard key={rel.id} course={rel} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Closing ---------- */}
      <section className={styles.closing} aria-labelledby="closing-heading">
        <div className={styles.closingInner}>
          <h2 id="closing-heading" className={styles.closingTitle}>
            Your calm begins with one breath
          </h2>
          <p className={styles.closingText}>
            Book your live one-to-one sessions for {course.title} and build a steady daily practice.
          </p>
          <CourseCheckoutLink courseSlug={course.slug} className="btnPrimary">
            <Sprout size={18} aria-hidden="true" />
            Enroll for {priceLabel}
            <ArrowRight size={17} aria-hidden="true" />
          </CourseCheckoutLink>
        </div>
        <Meadow />
      </section>
    </>
  );
}