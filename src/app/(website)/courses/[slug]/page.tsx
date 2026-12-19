import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import type { Course, CourseCategory } from "@/types/course";
import {
  ArrowDown,
  ArrowRight,
  BarChart,
  BookOpen,
  CheckCircle2,
  Clock,
  Globe,
  Leaf,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Sprout,
  Tag,
  Unlock,
  Users,
  type LucideIcon,
} from "lucide-react";
import { formatCoursePrice } from "@/lib/course-utils";

export const dynamic = "force-dynamic";
import MeditationCategoryPage from "@/components/courses/MeditationCategoryPage";
import CourseCurriculum from "@/components/courses/CourseCurriculum";
import CourseFAQ from "@/components/courses/CourseFAQ";
import CourseCard from "@/components/courses/CourseCard";
import EnrollButton, { BreathingGuide, CourseNav, CourseFloating } from "./EnrollButton";
import { Forest, HeroLandscape, HeroSky, LotusEmblem } from "./CourseScenes";
import styles from "./courseDetail.module.css";

type PageProps = { params: Promise<{ slug: string }> };

function mapDbCategory(c: {
  id: string;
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
  const effectiveCents =
    c.discountPriceUsd && c.discountPriceUsd < c.priceUsd
      ? c.discountPriceUsd
      : c.priceUsd;
  const levelMap: Record<string, Course["level"]> = {
    BEGINNER: "Beginner",
    INTERMEDIATE: "Intermediate",
    ADVANCED: "Advanced",
  };
  return {
    id: c.id,
    slug: c.slug,
    title: c.title,
    category: c.category?.slug || c.categoryId,
    subcategory: "",
    level: levelMap[c.level] || "Beginner",
    duration: c.durationLabel || "Self-paced",
    shortDescription: c.subtitle || "",
    description: c.description || "",
    thumbnail: c.imageUrl || "/images/course-placeholder.jpg",
    format: "Self-paced",
    instructor: {
      name: "SamaChitta",
      designation: "Mindfulness Guide",
      bio: "",
      image: "/logo/logo.svg",
    },
    language: "English",
    totalLessons: c.sessionCount,
    accessType: "lifetime",
    features: [],
    pricing: {
      type: effectiveCents === 0 ? "free" : "one-time",
      amount: effectiveCents / 100,
      currency: "USD",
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
        isPreview: lIdx === 0 && idx === 0,
      })),
    })),
    learningOutcomes: c.learningObjectives,
    benefits: c.benefits.map((b) => ({ title: b, description: "" })),
    requirements: c.requirements,
    faqs: Array.isArray(c.faqs)
      ? (c.faqs as Array<{ question: string; answer: string }>)
      : [],
    seo: { metaTitle: c.title, metaDescription: c.subtitle || "", keywords: [] },
    createdAt: c.createdAt.toISOString(),
  };
}

function buildMetadata(title: string, description: string, url: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "website" },
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const dbCat = await prisma.courseCategory.findUnique({ where: { slug } });
  if (dbCat) {
    return buildMetadata(
      dbCat.name,
      dbCat.shortDescription || dbCat.description || "",
      `/courses/${dbCat.slug}`
    );
  }
  const dbCourse = await prisma.course.findUnique({ where: { slug } });
  if (!dbCourse) {
    return { title: "Course Not Found" };
  }
  return buildMetadata(
    dbCourse.title,
    dbCourse.subtitle || dbCourse.description || "",
    `/courses/${dbCourse.slug}`
  );
}

function CheckList({
  id,
  title,
  items,
  icon: Icon,
}: {
  id?: string;
  title: string;
  items?: string[];
  icon: LucideIcon;
}) {
  if (!items?.length) return null;

  return (
    <div id={id} className={styles.block}>
      <h2 className={styles.sectionHeading}>{title}</h2>
      <ul className={styles.objectives}>
        {items.map((item) => (
          <li key={item}>
            <Icon size={18} className={styles.checkIcon} aria-hidden="true" />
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
    const catCourses = await prisma.course.findMany({
      where: { categoryId: dbCat.id, isPublished: true },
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

  if (!dbCourse || !dbCourse.isPublished) {
    notFound();
  }

  const session = await getSession();
  const enrollment = session
    ? await prisma.enrollment.findUnique({
        where: {
          userId_courseId: { userId: session.userId, courseId: dbCourse.id },
        },
        select: { id: true },
      })
    : null;
  const isEnrolled = Boolean(enrollment);

  const course = mapDbCourse(dbCourse);
  const category = dbCourse.category ? mapDbCategory(dbCourse.category) : undefined;
  const dbRelated = await prisma.course.findMany({
    where: {
      isPublished: true,
      id: { not: dbCourse.id },
      categoryId: dbCourse.categoryId,
    },
    include: { category: true },
    take: 3,
    orderBy: { createdAt: "desc" },
  });
  const relatedCourses = dbRelated.map(mapDbCourse);

  const { amount, type, originalAmount, discount } = course.pricing;
  const priceLabel = formatCoursePrice(amount, type);

  const facts = [
    { icon: Clock, caption: "Duration", label: course.duration },
    { icon: BarChart, caption: "Level", label: course.level },
    { icon: BookOpen, caption: "Lessons", label: `${course.totalLessons} lessons` },
    { icon: Globe, caption: "Language", label: course.language },
  ];

  const jumpLinks = [
    { id: "about", label: "Overview", show: true },
    { id: "learn", label: "What You’ll Learn", show: Boolean(course.learningOutcomes?.length) },
    { id: "curriculum", label: "Curriculum", show: true },
    { id: "benefits", label: "How It Helps", show: Boolean(course.benefits?.length) },
    { id: "audience", label: "Who It’s For", show: Boolean(course.audience?.length) },
    { id: "faq", label: "FAQs", show: course.faqs.length > 0 },
  ]
    .filter((link) => link.show)
    .map(({ id, label }) => ({ id, label }));

  const initials = course.instructor.name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const courseJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: course.title,
    description: course.description,
    provider: { "@type": "Organization", name: "Samachitta" },
    offers: {
      "@type": "Offer",
      price: amount.toFixed(2),
      priceCurrency: "USD",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(courseJsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <CourseFloating title={course.title} priceLabel={priceLabel} />

      <section className={styles.hero}>
        <HeroSky />

        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroText}>
            <span className={styles.eyebrow}>
              <Leaf size={15} aria-hidden="true" />
              {category?.name || "Online Course"}
            </span>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.subtitle}>{course.shortDescription}</p>

            <ul className={styles.facts}>
              {facts.map(({ icon: Icon, caption, label }) => (
                <li key={caption}>
                  <Icon size={18} aria-hidden="true" />
                  <span>
                    <small>{caption}</small>
                    {label}
                  </span>
                </li>
              ))}
            </ul>

            <div className={styles.heroActions}>
              <div className={styles.teacher}>
                <span className={styles.teacherAvatar} aria-hidden="true">
                  {initials}
                </span>
                <span>
                  <small>Taught by</small>
                  {course.instructor.name}
                </span>
              </div>
              <a href="#curriculum" className={styles.ghost}>
                View curriculum
                <ArrowDown size={16} aria-hidden="true" />
              </a>
              <BreathingGuide />
            </div>
          </div>

          <div id="enroll" className={styles.enrollCard}>
            <div className={styles.cover}>
              {course.thumbnail ? (
                <Image
                  src={course.thumbnail}
                  alt={course.title}
                  fill
                  priority
                  sizes="(max-width: 900px) 90vw, 28rem"
                  className={styles.coverImg}
                />
              ) : (
                <LotusEmblem />
              )}
              <div className={styles.coverMeta}>
                <span className={styles.coverBadge}>
                  <BookOpen size={14} aria-hidden="true" />
                  {course.totalLessons} lessons
                </span>
                {discount ? (
                  <span className={styles.saveRibbon}>
                    <Tag size={14} aria-hidden="true" />
                    Save {discount}%
                  </span>
                ) : null}
              </div>
            </div>

            <div className={styles.enrollBody}>
              <span className={styles.priceLabel}>Course Tuition (USD)</span>
              <div className={styles.priceRow}>
                <span className={styles.price}>{priceLabel}</span>
                {originalAmount ? (
                  <s className={styles.oldPrice} aria-label={`Original price ${formatCoursePrice(originalAmount)}`}>
                    {formatCoursePrice(originalAmount)}
                  </s>
                ) : null}
              </div>
              <EnrollButton isEnrolled={isEnrolled} courseSlug={course.slug} />

              <ul className={styles.assurances}>
                <li>
                  <Unlock size={16} aria-hidden="true" />
                  {course.accessType}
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

      <section className="section">
        <div className={`container ${styles.contentGrid}`}>
          <div>
            <div id="about" className={styles.anchor}>
              <h2 className={styles.sectionHeading}>About This Course</h2>
              <p className={styles.description}>{course.description}</p>
            </div>

            <CheckList title="Course Benefits" items={course.features} icon={ShieldCheck} />
            <CheckList id="learn" title="What You’ll Learn" items={course.learningOutcomes} icon={CheckCircle2} />

            <div id="curriculum" className={styles.block}>
              <h2 className={styles.sectionHeading}>Course Curriculum</h2>
              <CourseCurriculum modules={course.modules} />
            </div>

            {course.benefits && course.benefits.length > 0 && (
              <div id="benefits" className={styles.block}>
                <h2 className={styles.sectionHeading}>How This Course Helps You</h2>
                <div className={styles.benefits}>
                  {course.benefits.map((b) => (
                    <div key={b.title} className={styles.benefit}>
                      <h3>{b.title}</h3>
                      <p>{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <CheckList id="audience" title="Who Is This Course For?" items={course.audience} icon={Users} />

            {course.safetyNote && (
              <div className={`${styles.block} ${styles.safety}`} role="note">
                <ShieldAlert size={22} className={styles.checkIcon} aria-hidden="true" />
                <div>
                  <h2>Who Should Approach This Course With Extra Care?</h2>
                  <p>{course.safetyNote}</p>
                </div>
              </div>
            )}

            <CheckList title="Requirements" items={course.requirements} icon={CheckCircle2} />

            {course.faqs.length > 0 && (
              <div id="faq" className={styles.block}>
                <h2 className={styles.sectionHeading}>Frequently Asked Questions</h2>
                <CourseFAQ faqs={course.faqs} />
              </div>
            )}
          </div>

          <aside className={styles.sidebar}>
            <CourseNav links={jumpLinks} />
            <a href="#enroll" className={`btnSecondary ${styles.button}`}>
              Enroll for {priceLabel}
            </a>
            <div className={styles.instructorCard}>
              <span className={styles.avatar} aria-hidden="true">
                {initials}
              </span>
              <h2>Your Instructor</h2>
              <strong>{course.instructor.name}</strong>
              <span>{course.instructor.designation}</span>
              <p>{course.instructor.bio}</p>
              <Link href="/about" className={styles.aboutLink}>
                Read Instructor Bio
              </Link>
            </div>
          </aside>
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

      <section className={styles.closing} aria-labelledby="closing-heading">
        <div className={styles.closingInner}>
          <h2 id="closing-heading" className={styles.closingTitle}>
            Your calm begins with one breath
          </h2>
          <p className={styles.closingText}>
            Join {course.title} and build a steady daily practice, at your own pace.
          </p>
          <a href="#enroll" className="btnPrimary">
            <Sprout size={18} aria-hidden="true" />
            Enroll for {priceLabel}
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
        <Forest />
      </section>
    </>
  );
}