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

const turns = (count: number) => Array.from({ length: count }, (_, i) => (360 / count) * i);

function Mandala({ className }: { className: string }) {
  return (
    <svg className={`${styles.mandala} ${className}`} viewBox="-200 -200 400 400" aria-hidden="true" focusable="false">
      {[52, 108, 150, 190].map((r) => <circle key={r} r={r} />)}
      {turns(12).map((a) => (
        <path key={`p${a}`} className={styles.petal} transform={`rotate(${a})`} d="M0-52C26-78 20-104 0-128C-20-104-26-78 0-52Z" />
      ))}
      {turns(24).map((a) => (
        <path key={`o${a}`} transform={`rotate(${a})`} d="M-20-148Q0-206 20-148" />
      ))}
    </svg>
  );
}

// Decorative only: sits behind the content.
function Background() {
  return (
    <>
      <span className={styles.dots} aria-hidden="true" />
      <Mandala className={styles.mandalaTop} />
      <Mandala className={styles.mandalaBottom} />

      <svg className={styles.sparks} viewBox="0 0 1440 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
        {[[120, 110], [330, 380], [610, 70], [900, 460], [1180, 140], [1340, 420]].map(([x, y], i) => (
          <circle key={x} className={styles.spark} style={{ animationDelay: `${i * -0.9}s` }} cx={x} cy={y} r="3.5" />
        ))}
      </svg>

      <svg className={styles.waves} viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className={styles.waveBack} d="M0 70Q180 20 360 70T720 70T1080 70T1440 70V160H0Z" />
        <path className={styles.waveFront} d="M0 110Q180 70 360 110T720 110T1080 110T1440 110V160H0Z" />
      </svg>
    </>
  );
}

export default function FeaturedCourses(_props: FeaturedCoursesProps) {
  const categories = getAllCategories();
  const allCourses = getPublishedCourses();

  return (
    <section className={`section ${styles.section}`}>
      <Background />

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