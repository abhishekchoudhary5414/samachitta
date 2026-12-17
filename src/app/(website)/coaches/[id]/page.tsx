import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import styles from "./CoachProfile.module.css";

export const dynamic = "force-dynamic";

export default async function CoachProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const coach = await prisma.lifeCoach.findUnique({
    where: { id },
    include: {
      user: { select: { name: true } },
      courses: {
        include: {
          course: {
            select: {
              id: true,
              title: true,
              slug: true,
              durationLabel: true,
              subtitle: true,
            },
          },
        },
      },
      _count: { select: { assignments: true } },
    },
  });

  if (!coach || coach.status !== "ACTIVE") {
    notFound();
  }

  return (
    <main className={styles.wrapper}>
      <Link href="/#life-coaches" className={styles.backLink}>
        <ArrowBackIcon fontSize="small" />
        <span>Back to Life Coaches</span>
      </Link>

      <div className={styles.heroCard}>
        <div className={styles.avatarWrap}>
          {coach.profileImage ? (
            <img
              src={coach.profileImage}
              alt={coach.user.name}
              className={styles.avatar}
            />
          ) : (
            <div className={styles.avatarFallback}>
              {coach.user.name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className={styles.heroInfo}>
          <h1 className={styles.name}>{coach.user.name}</h1>
          <p className={styles.designation}>{coach.designation}</p>
          <p className={styles.meta}>
            {coach.experienceYears}+ years experience •{" "}
            {coach.languages.join(", ")} • {coach._count.assignments} students
            guided
          </p>
          <div className={styles.tags}>
            {coach.specializations.map((s) => (
              <span key={s} className={styles.tag}>
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>

      <section className={styles.section}>
        <h2>Biography</h2>
        <p className={styles.bodyText}>{coach.biography}</p>

        {coach.philosophy && (
          <>
            <h3>Philosophy &amp; Approach</h3>
            <p className={styles.bodyText}>{coach.philosophy}</p>
          </>
        )}

        {(coach.qualifications || coach.certifications) && (
          <div className={styles.credsGrid}>
            {coach.qualifications && (
              <div>
                <h3>Qualifications</h3>
                <p className={styles.bodyText}>{coach.qualifications}</p>
              </div>
            )}
            {coach.certifications && (
              <div>
                <h3>Certifications</h3>
                <p className={styles.bodyText}>{coach.certifications}</p>
              </div>
            )}
          </div>
        )}
      </section>

      {coach.courses.length > 0 && (
        <section className={styles.section}>
          <h2>Associated Courses</h2>
          <div className={styles.coursesGrid}>
            {coach.courses.map(({ course }) => (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className={styles.courseCard}
              >
                <h3>{course.title}</h3>
                <p>{course.durationLabel}</p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
