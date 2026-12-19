import Link from "next/link";
import { ArrowRight, CircleCheck, Clock, Flower2, Sparkles } from "lucide-react";
import styles from "./CustomerCourses.module.css";

export interface CustomerEnrollmentItem {
  id: string;
  courseTitle: string;
  courseSlug: string;
  durationLabel: string;
  progressPercent: number;
  modules: Array<{
    title: string;
    lessons: Array<{
      id: string;
      title: string;
      description: string | null;
      videoUrl: string | null;
      durationMinutes: number;
    }>;
  }>;
  completedLessonIds: string[];
}

function getStage(progress: number) {
  if (progress >= 100) return { status: "Completed", action: "Revisit Course" };
  if (progress > 0) return { status: "In progress", action: "Continue Learning" };
  return { status: "Ready to begin", action: "Start Course" };
}

/* Lotus over still water, framed by ripples */
function LotusArt({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 320 112"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {[34, 54, 74, 94].map((radius) => (
        <circle key={radius} cx="160" cy="98" r={radius} strokeDasharray="1 5" strokeLinecap="round" />
      ))}
      {[-62, -31, 0, 31, 62].map((angle) => (
        <path
          key={angle}
          d="M160 92c-15-16-15-40 0-58 15 18 15 42 0 58Z"
          transform={`rotate(${angle} 160 92)`}
        />
      ))}
      <path d="M0 98q40-10 80 0t80 0 80 0 80 0" />
    </svg>
  );
}

function CourseCard({ course, onContinue }: { course: CustomerEnrollmentItem; onContinue: (courseSlug: string) => void }) {
  const progress = Math.round(Math.min(100, Math.max(0, course.progressPercent)));
  const { status, action } = getStage(progress);
  const StatusIcon = progress >= 100 ? CircleCheck : Sparkles;

  return (
    <article className={styles.card}>
      <div className={styles.cover}>
        <LotusArt className={styles.coverArt} />
        <span className={styles.badge}>
          <StatusIcon size={13} aria-hidden="true" />
          {status}
        </span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.courseTitle}>{course.courseTitle}</h3>
        <p className={styles.meta}>
          <Clock size={14} aria-hidden="true" />
          {course.durationLabel}
        </p>

        <div className={styles.progressRow}>
          <span>Your progress</span>
          <strong className={styles.percent}>{progress}% Complete</strong>
        </div>
        <progress
          className={styles.progress}
          value={progress}
          max={100}
          aria-label={`${course.courseTitle} progress`}
        />

        <button
          type="button"
          onClick={() => onContinue(course.courseSlug)}
          className={`btnPrimary ${styles.cta}`}
          aria-label={`${action}: ${course.courseTitle}`}
        >
          {action}
          <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}

export default function CustomerCourses({
  enrollments,
  onContinue,
}: {
  enrollments: CustomerEnrollmentItem[];
  onContinue: (courseSlug: string) => void;
}) {
  return (
    <section className={styles.panel} aria-labelledby="my-courses-heading">
      <div className={styles.intro}>
        <h2 id="my-courses-heading" className={styles.heading}>
          Your Meditation &amp; Manifestation Journey
        </h2>
        <p className={styles.lead}>
          A few mindful minutes can help you feel calmer, clearer and closer to
          the life you want to create.
        </p>
      </div>

      {enrollments.length === 0 ? (
        <div className={styles.empty}>
          <LotusArt className={styles.emptyArt} />
          <h3 className={styles.courseTitle}>Your next chapter starts here</h3>
          <p className={styles.emptyText}>
            You haven&apos;t enrolled in any courses yet. Find a guided
            meditation, mindfulness or manifestation course that fits your life.
          </p>
          <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
            <Flower2 size={16} aria-hidden="true" />
            Explore Our Courses
            <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className={styles.grid}>
          {enrollments.map((course) => (
            <li key={course.id} className={styles.cell}>
              <CourseCard course={course} onContinue={onContinue} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}