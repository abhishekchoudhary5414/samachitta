import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Link from "next/link";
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
import {
  formatCoursePrice,
  getAllCategories,
  getCategoryById,
  getCourseBySlug,
  getPublishedCourses,
  getRelatedCourses,
} from "@/lib/course-utils";
import MeditationCategoryPage from "@/components/courses/MeditationCategoryPage";
import CourseCurriculum from "@/components/courses/CourseCurriculum";
import CourseFAQ from "@/components/courses/CourseFAQ";
import CourseCard from "@/components/courses/CourseCard";
import Breadcrumb from "@/components/common/Breadcrumb";
import EnrollButton, { BreathingGuide, CourseNav, CourseFloating } from "./EnrollButton";
import { Forest, HeroLandscape, HeroSky, LotusEmblem } from "./CourseScenes";
import styles from "./courseDetail.module.css";

type PageProps = { params: Promise<{ slug: string }> };

const findCategory = (slug: string) =>
  getAllCategories().find((c) => c.slug === slug);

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
  const category = findCategory(slug);
  if (category) {
    const { metaTitle, metaDescription } = category.seo;
    return buildMetadata(metaTitle, metaDescription, `/courses/${category.slug}`);
  }

  const course = getCourseBySlug(slug);
  if (!course) {
    return { title: "Course Not Found" };
  }
  const { metaTitle, metaDescription, keywords } = course.seo;
  return {
    ...buildMetadata(metaTitle, metaDescription, `/courses/${course.slug}`),
    keywords,
  };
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
  const matchedCategory = findCategory(slug);

  if (matchedCategory) {
    return (
      <MeditationCategoryPage
        category={matchedCategory}
        courses={getPublishedCourses().filter((c) => c.category === matchedCategory.id)}
      />
    );
  }

  const course = getCourseBySlug(slug);

  if (!course) {
    notFound();
  }

  const category = getCategoryById(course.category);
  const relatedCourses = getRelatedCourses(course, 3);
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

      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Courses", href: "/courses" },
          ...(category ? [{ label: category.name, href: `/courses/${category.slug}` }] : []),
          { label: course.title },
        ]}
      />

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
              <EnrollButton courseId={course.id} isEnrolled={false} courseSlug={course.slug} />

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