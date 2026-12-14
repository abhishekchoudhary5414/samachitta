import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { getAllCategories, getPublishedCourses } from "@/lib/course-utils";
import styles from "./FeaturedCourses.module.css";

export interface CourseCardItem {
  id: string;
  title: string;
  slug: string;
  subtitle: string | null;
  priceUsd: number;
  level: string;
  durationLabel: string;
  lessonCount: number;
  categoryName: string;
}

interface FeaturedCoursesProps {
  courses?: CourseCardItem[];
}

export default function FeaturedCourses(_props: FeaturedCoursesProps) {
  const categories = getAllCategories();
  const allCourses = getPublishedCourses();

  return (
    <section className="section">
      <div className="container">
        <div className="sectionHeader">
          <span className="sectionEyebrow">Online Academy</span>
          <h2 className="sectionTitle">
            Online Meditation &amp; Manifestation Courses
          </h2>
          <p className="sectionSubtitle">
            Explore our three core learning paths—self-paced video lessons,
            guided meditation audio, and practical exercises priced in USD.
          </p>
        </div>

        <div className={styles.grid}>
          {categories.map((cat) => {
            const count = allCourses.filter((c) => c.category === cat.id).length;
            return (
              <article key={cat.id} className={styles.card}>
                <div className={styles.cover}>
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className={styles.coverImage}
                  />
                  <div className={styles.coverOverlay} />
                  <span className={styles.tagline}>{cat.tagline}</span>
                </div>

                <div className={styles.body}>
                  <span className={styles.countBadge}>
                    <BookOpen size={14} aria-hidden="true" />
                    {count} {count === 1 ? "Course" : "Courses"}
                  </span>

                  <h3 className={styles.title}>{cat.name}</h3>
                  <p className={styles.desc}>{cat.description}</p>

                  <ul className={styles.topics}>
                    {cat.topics.map((topic) => (
                      <li key={topic}>{topic}</li>
                    ))}
                  </ul>

                  <Link href={`/courses/${cat.slug}`} className="btnPrimary">
                    Explore Courses
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>

        <div className={styles.footerCta}>
          <Link href="/courses" className="btnSecondary">
            Browse All Courses
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
