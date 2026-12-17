import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Flower2, ArrowRight } from "lucide-react";
import styles from "./MeetLifeCoaches.module.css";

export default async function MeetLifeCoaches() {
  const coaches = await prisma.lifeCoach.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    include: {
      user: { select: { name: true } },
      courses: {
        include: { course: { select: { id: true, title: true } } },
      },
      _count: { select: { assignments: true } },
    },
  });

  if (coaches.length === 0) {
    return null;
  }

  return (
    <section
      id="life-coaches"
      className={styles.section}
      aria-labelledby="meet-coaches-heading"
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={15} aria-hidden="true" />
            <span>Guided Support</span>
          </span>
          <h2 id="meet-coaches-heading" className={styles.heading}>
            Meet Your Life Coaches
          </h2>
          <p className={styles.subtitle}>
            Discover experienced guides who will help you develop mindfulness,
            inner balance, self-awareness, and personal growth.
          </p>
        </div>

        <div className={styles.grid}>
          {coaches.map((coach) => (
            <article key={coach.id} className={styles.card}>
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

              <div className={styles.body}>
                <h3 className={styles.name}>{coach.user.name}</h3>
                <p className={styles.designation}>{coach.designation}</p>
                <p className={styles.bio}>{coach.shortBio}</p>

                <div className={styles.tags}>
                  {coach.specializations.slice(0, 3).map((spec) => (
                    <span key={spec} className={styles.tag}>
                      {spec}
                    </span>
                  ))}
                </div>

                <div className={styles.meta}>
                  <span>{coach.experienceYears}+ yrs experience</span>
                  <span>•</span>
                  <span>{coach.languages.join(", ")}</span>
                  <span>•</span>
                  <span>{coach._count.assignments} students guided</span>
                </div>

                {coach.courses.length > 0 && (
                  <p className={styles.coursesLine}>
                    Courses: {coach.courses.map((c) => c.course.title).join(", ")}
                  </p>
                )}

                <div className={styles.actionsRow}>
                  <Link
                    href={`/coaches/${coach.id}`}
                    className={styles.profileBtn}
                  >
                    <span>View Profile</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                  <Link
                    href={`/dashboard?requestCoach=${coach.id}`}
                    className={styles.requestBtn}
                  >
                    Request This Coach
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
