"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ChevronRight,
  ArrowDown,
  Clock,
  BookOpen,
  Sparkles,
  Wind,
  Heart,
  Laptop,
  Smile,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import CourseCard from "@/components/courses/CourseCard";
import CourseFAQ from "@/components/courses/CourseFAQ";
import Breadcrumb from "@/components/common/Breadcrumb";
import type { Course, CourseCategory, CourseFAQ as FAQItem } from "@/types/course";
import styles from "./MeditationCategoryPage.module.css";

const TOPICS = [
  {
    title: "Meditation for Beginners",
    description:
      "Gentle, step-by-step foundations to help you build a calm 10-minute daily habit.",
    image:
      "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Mindfulness Mastery",
    description:
      "Bring steady presence into work, conversations, and everyday routines.",
    image:
      "https://images.unsplash.com/photo-1545205597-3d9d02c29597?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Deep Relaxation & Sleep",
    description:
      "Unwind at night with progressive body scans and calming evening audio.",
    image:
      "https://images.unsplash.com/photo-1511295742362-92c96b1cf484?auto=format&fit=crop&w=600&q=80",
  },
  {
    title: "Breathwork & Inner Balance",
    description:
      "Simple, desk-friendly breathing resets to release tension and restore focus.",
    image:
      "https://images.unsplash.com/photo-1518241353330-0f7941c2d9b5?auto=format&fit=crop&w=600&q=80",
  },
];

const BENEFITS = [
  {
    icon: Clock,
    title: "Learn at Your Own Pace",
    text: "Move through video lessons and guided audio on your own schedule.",
  },
  {
    icon: Sparkles,
    title: "Guided Learning Experiences",
    text: "Structured modules designed to take the guesswork out of practice.",
  },
  {
    icon: Smile,
    title: "Beginner-Friendly Programs",
    text: "Clear, approachable instruction with no prior experience required.",
  },
  {
    icon: Wind,
    title: "Practical Daily Exercises",
    text: "Short 5–15 minute practices you can use during busy US workdays.",
  },
  {
    icon: Laptop,
    title: "Flexible Online Access",
    text: "Stream anytime from desktop, tablet, or mobile across the United States.",
  },
];

const CATEGORY_FAQS: FAQItem[] = [
  {
    question: "What is meditation and mindfulness?",
    answer:
      "Meditation is a dedicated practice of training attention and awareness, while mindfulness is the habit of bringing calm, non-judgmental presence into everyday moments.",
  },
  {
    question: "Can beginners take these courses?",
    answer:
      "Yes. Our Meditation & Mindfulness courses are structured with clear, step-by-step guidance so complete beginners feel comfortable from day one.",
  },
  {
    question: "How much time should I spend practicing?",
    answer:
      "Most students start with 10 to 15 minutes per day. Consistency matters much more than length.",
  },
  {
    question: "Are the courses self-paced?",
    answer:
      "Yes, our core Meditation & Mindfulness courses are self-paced with lifetime access so you can revisit lessons anytime.",
  },
  {
    question: "Can I access purchased courses later?",
    answer:
      "Yes. Once enrolled, your courses remain available in your personal dashboard whenever you want to review them.",
  },
  {
    question: "Do I need previous meditation experience?",
    answer:
      "No prior experience is needed. You will learn everything from posture and breathing to working gently with a wandering mind.",
  },
];

export default function MeditationCategoryPage({
  category,
  courses,
}: {
  category: CourseCategory;
  courses: Course[];
}) {
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [sortBy, setSortBy] = useState("recommended");

  const isManifestation = category.slug === "manifestation-abundance";
  const isPersonalGrowth = category.slug === "personal-growth";

  const heroTitle = isManifestation
    ? "Create Your Vision with Manifestation & Abundance"
    : isPersonalGrowth
      ? "Become Your Best Self with Personal Growth & Self-Love"
      : "Discover the Power of Meditation & Mindfulness";

  const aboutHeading = isManifestation
    ? "Align Your Mindset & Daily Actions"
    : isPersonalGrowth
      ? "Build Confidence, Boundaries & Self-Compassion"
      : "Make Space for a More Mindful Life";

  const finalHeading = isManifestation
    ? "Your Journey Toward Intentional Abundance Starts Here"
    : isPersonalGrowth
      ? "Your Journey Toward Self-Love & Growth Starts Here"
      : "Your Journey Toward a More Mindful Life Starts Here";

  const displayTopics = category.topics.map((topicTitle, idx) => ({
    title: topicTitle,
    description: TOPICS[idx]?.description || category.description,
    image: TOPICS[idx]?.image || category.image,
  }));
  const totalLessons = courses.reduce((sum, c) => sum + c.totalLessons, 0);
  const formats = Array.from(new Set(courses.map((c) => c.format))).join(" & ");

  const filtered = useMemo(() => {
    return courses
      .filter((c) => {
        if (activeFilter === "ALL") return true;
        if (activeFilter === "Self-paced" || activeFilter === "Live") {
          return c.format === activeFilter;
        }
        return c.level === activeFilter;
      })
      .sort((a, b) => {
        if (sortBy === "price-asc") return a.pricing.amount - b.pricing.amount;
        if (sortBy === "price-desc") return b.pricing.amount - a.pricing.amount;
        if (sortBy === "newest") return b.createdAt.localeCompare(a.createdAt);
        return Number(b.isPopular) - Number(a.isPopular);
      });
  }, [courses, activeFilter, sortBy]);

  return (
    <>
      {/* 1. Breadcrumb Navigation */}
      <Breadcrumb
        items={[
          { label: "Home", href: "/" },
          { label: "Courses", href: "/courses" },
          { label: category.name },
        ]}
      />

      {/* 2. Category Hero Section */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroGrid}`}>
          <div className={styles.heroContent}>
            <span className="sectionEyebrow">{category.tagline.toUpperCase()}</span>
            <h1 className={styles.heroTitle}>{heroTitle}</h1>
            <p className={styles.heroDesc}>{category.description}</p>

            <div className={styles.statsRow}>
              <div className={styles.statItem}>
                <BookOpen size={16} aria-hidden="true" />
                <span>
                  {courses.length} {courses.length === 1 ? "Course" : "Courses"}
                </span>
              </div>
              <div className={styles.statItem}>
                <Clock size={16} aria-hidden="true" />
                <span>{totalLessons} Guided Lessons</span>
              </div>
              {formats && (
                <div className={styles.statItem}>
                  <Sparkles size={16} aria-hidden="true" />
                  <span>{formats}</span>
                </div>
              )}
            </div>

            <a href="#courses-list" className="btnPrimary">
              Explore Courses
              <ArrowDown size={17} aria-hidden="true" />
            </a>
          </div>

          <div className={styles.heroVisual}>
            <div className={styles.heroImageWrap}>
              <Image
                src={category.image}
                alt="Peaceful meditation and mindfulness practice"
                fill
                priority
                sizes="(max-width: 900px) 100vw, 45vw"
                className={styles.heroImage}
              />
            </div>
          </div>
        </div>
      </section>

      {/* 3. About Meditation & Mindfulness */}
      <section className="section">
        <div className="container">
          <div className="sectionHeader">
            <span className="sectionEyebrow">Understanding the Practice</span>
            <h2 className="sectionTitle">{aboutHeading}</h2>
          </div>

          <div className={styles.aboutGrid}>
            <div className={styles.aboutCard}>
              <Heart size={22} className={styles.aboutIcon} aria-hidden="true" />
              <h3>What Meditation &amp; Mindfulness Mean</h3>
              <p>
                Meditation is a dedicated pause to train gentle focus, while
                mindfulness is the practice of noticing the present moment with
                curiosity rather than judgment.
              </p>
            </div>
            <div className={styles.aboutCard}>
              <Wind size={22} className={styles.aboutIcon} aria-hidden="true" />
              <h3>How Guided &amp; Breathing Practices Help</h3>
              <p>
                Guided audio and intentional breathing techniques give your mind
                a clear anchor, supporting relaxation and a steadier daily
                rhythm.
              </p>
            </div>
            <div className={styles.aboutCard}>
              <CheckCircle2
                size={22}
                className={styles.aboutIcon}
                aria-hidden="true"
              />
              <h3>Bringing Mindfulness Into Daily Routines</h3>
              <p>
                Even 5 to 10 minutes in the morning, between meetings, or before
                sleep can help you transition through your day with greater
                clarity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. What You Can Explore */}
      <section className="section sectionLight">
        <div className="container">
          <div className="sectionHeader">
            <span className="sectionEyebrow">Learning Topics</span>
            <h2 className="sectionTitle">What You Can Explore</h2>
          </div>

          <div className={styles.topicsGrid}>
            {displayTopics.map((topic) => (
              <article key={topic.title} className={styles.topicCard}>
                <div className={styles.topicImageWrap}>
                  <Image
                    src={topic.image}
                    alt={topic.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 25vw"
                    className={styles.topicImage}
                  />
                </div>
                <div className={styles.topicBody}>
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                  <a href="#courses-list" className={styles.topicLink}>
                    Explore Courses <ArrowRight size={14} aria-hidden="true" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5 & 6. All Meditation & Mindfulness Courses + Filters */}
      <section id="courses-list" className="section">
        <div className="container">
          <div className="sectionHeader">
            <span className="sectionEyebrow">Course Catalog</span>
            <h2 className="sectionTitle">
              Explore {category.name} Courses
            </h2>
            <p className="sectionSubtitle">
              Find a guided learning experience that fits your goals, schedule,
              and experience level.
            </p>
          </div>

          <div className={styles.filterBar}>
            <div className={styles.filterPills} role="tablist" aria-label="Filter courses">
              {[
                { id: "ALL", label: "All Courses" },
                { id: "Beginner", label: "Beginner" },
                { id: "Intermediate", label: "Intermediate" },
                { id: "Advanced", label: "Advanced" },
                { id: "Self-paced", label: "Self-Paced" },
                { id: "Live", label: "Live Courses" },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFilter === f.id}
                  onClick={() => setActiveFilter(f.id)}
                  className={
                    activeFilter === f.id ? styles.pillActive : styles.pill
                  }
                >
                  {f.label}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort courses"
              className={styles.sortSelect}
            >
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className={styles.emptyState}>
              <p>No courses match the selected filter.</p>
            </div>
          ) : (
            <div className={styles.courseGrid}>
              {filtered.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 7. Why Learn With Us? */}
      <section className="section sectionLight">
        <div className="container">
          <div className="sectionHeader">
            <span className="sectionEyebrow">Our Approach</span>
            <h2 className="sectionTitle">Why Learn With Us?</h2>
          </div>

          <div className={styles.benefitsGrid}>
            {BENEFITS.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.title} className={styles.benefitCard}>
                  <div className={styles.benefitIcon}>
                    <Icon size={22} aria-hidden="true" />
                  </div>
                  <h3>{b.title}</h3>
                  <p>{b.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Frequently Asked Questions */}
      <section className="section">
        <div className="container" style={{ maxWidth: "820px" }}>
          <div className="sectionHeader">
            <span className="sectionEyebrow">Questions &amp; Answers</span>
            <h2 className="sectionTitle">Frequently Asked Questions</h2>
          </div>
          <CourseFAQ faqs={CATEGORY_FAQS} />
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className={styles.finalCta}>
        <div className={`container ${styles.finalCtaInner}`}>
          <h2>{finalHeading}</h2>
          <p>
            Explore guided courses and discover practices that fit naturally
            into your everyday routine.
          </p>
          <a href="#courses-list" className={styles.ctaLightBtn}>
            Explore All Courses
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </div>
      </section>
    </>
  );
}
