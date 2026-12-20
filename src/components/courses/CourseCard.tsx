import Image from "next/image";
import Link from "next/link";
import { Clock, BookOpen, BarChart, Video } from "lucide-react";
import { formatCoursePrice, getCategoryById } from "@/lib/course-utils";
import type { Course } from "@/types/course";
import CourseCheckoutLink from "./CourseCheckoutLink";
import styles from "./CourseCard.module.css";

export default function CourseCard({
  course,
  isEnrolled = false,
}: {
  course: Course;
  isEnrolled?: boolean;
}) {
  const category = getCategoryById(course.category);
  const priceLabel = formatCoursePrice(course.pricing.amount, course.pricing.type);

  return (
    <article className={styles.card}>
      <div className={styles.cover}>
        <Image
          src={course.thumbnail}
          alt={course.title}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className={styles.thumb}
        />
        <div className={styles.coverOverlay} />
        <div className={styles.coverTop}>
          <span className={styles.categoryBadge}>
            {category?.name || course.category}
          </span>
          {course.pricing.discount ? (
            <span className={styles.discountBadge}>
              Save {course.pricing.discount}%
            </span>
          ) : null}
        </div>
        <span className={styles.formatTag}>
          <Video size={13} aria-hidden="true" />
          {course.format}
        </span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{course.title}</h3>
        <p className={styles.desc}>{course.shortDescription}</p>

        <div className={styles.instructor}>
          <Image
            src={course.instructor.image}
            alt={course.instructor.name}
            width={28}
            height={28}
            className={styles.avatar}
          />
          <span>{course.instructor.name}</span>
        </div>

        <div className={styles.meta}>
          <span>
            <Clock size={14} aria-hidden="true" />
            {course.duration}
          </span>
          <span>
            <BookOpen size={14} aria-hidden="true" />
            {course.totalLessons} Lessons
          </span>
          <span>
            <BarChart size={14} aria-hidden="true" />
            {course.level}
          </span>
        </div>

        <div className={styles.priceRow}>
          <strong className={styles.price}>{priceLabel}</strong>
          {course.pricing.originalAmount && course.pricing.originalAmount > course.pricing.amount ? (
            <>
              <span className={styles.originalPrice}>
                {formatCoursePrice(course.pricing.originalAmount)}
              </span>
              <span
                style={{
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  padding: "0.15rem 0.5rem",
                  borderRadius: "999px",
                  background: "var(--primary-soft)",
                  color: "var(--primary)",
                }}
              >
                {Math.round((1 - course.pricing.amount / course.pricing.originalAmount) * 100)}% OFF
              </span>
            </>
          ) : null}
        </div>

        <div className={styles.actions}>
          <Link href={`/courses/${course.slug}`} className="btnSecondary">
            View Course
          </Link>
          {isEnrolled ? (
            <Link href={`/dashboard/courses/${course.slug}`} className="btnPrimary">
              Continue Learning
            </Link>
          ) : (
            <CourseCheckoutLink courseSlug={course.slug} className="btnPrimary">
              Enroll Now
            </CourseCheckoutLink>
          )}
        </div>
      </div>
    </article>
  );
}
