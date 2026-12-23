import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Flower2, HeartHandshake, Sparkles, Users } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { pageMetadata } from "@/lib/seo/metadata";
import CoachAvatar from "@/components/LifeCoaches/CoachAvatar";
import styles from "./coaches.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = pageMetadata("/coaches");

export default async function CoachesPage() {
  const coaches = await prisma.lifeCoach.findMany({
    where: { status: "ACTIVE" },
    orderBy: [{ createdAt: "asc" }],
    include: {
      user: { select: { name: true } },
      courses: { include: { course: { select: { id: true, title: true } } } },
      _count: { select: { assignments: true } },
    },
  });

  return (
    <main className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.container}>
        <header className={styles.hero}>
          <span className={styles.eyebrow}><Flower2 size={15} aria-hidden="true" /> Guided support</span>
          <h1>Meet Your Life Coaches</h1>
          <p>Find a thoughtful guide to support your meditation, mindfulness, and personal growth journey.</p>
          <div className={styles.heroNote}><HeartHandshake size={17} aria-hidden="true" /><span>Experienced, compassionate support—at your pace.</span></div>
        </header>

        {coaches.length ? (
          <>
            <div className={styles.results}>
              <span><Users size={16} aria-hidden="true" /> Showing {coaches.length} {coaches.length === 1 ? "coach" : "coaches"}</span>
              <Link href="/book-session">Not sure who to choose? Talk with us <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
            <div className={styles.grid}>
              {coaches.map((coach) => {
                const name = coach.user.name;
                const courses = coach.courses.map(({ course }) => course.title).join(", ");
                return (
                  <article key={coach.id} className={styles.card}>
                    <div className={styles.cardTop}>
                      <div className={styles.avatar}><CoachAvatar name={name} imageUrl={coach.profileImage} /></div>
                      <span className={styles.experience}><Sparkles size={13} aria-hidden="true" />{coach.experienceYears}+ years</span>
                    </div>
                    <div className={styles.identity}>
                      <h2>{name}</h2>
                      <p>{coach.designation}</p>
                    </div>
                    <p className={styles.bio}>{coach.shortBio}</p>
                    {coach.specializations.length > 0 && <ul className={styles.tags} aria-label="Specializations">{coach.specializations.slice(0, 4).map((tag) => <li key={tag}>{tag}</li>)}</ul>}
                    <div className={styles.details}>
                      <span><Users size={14} aria-hidden="true" />{coach._count.assignments} students guided</span>
                      <span><Flower2 size={14} aria-hidden="true" />{coach.languages.join(", ")}</span>
                      {courses && <span className={styles.courseDetail}>{courses}</span>}
                    </div>
                    <div className={styles.actions}>
                      <Link href={`/coaches/${coach.id}`} className={styles.profileLink}>View full profile <ArrowRight size={15} aria-hidden="true" /></Link>
                      <Link href={`/dashboard?requestCoach=${encodeURIComponent(coach.id)}`} className={styles.requestLink}>Request this coach <Sparkles size={14} aria-hidden="true" /></Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        ) : (
          <section className={styles.empty}>
            <span><Flower2 size={28} aria-hidden="true" /></span>
            <h2>Coach introductions are on their way</h2>
            <p>Our coaching team is preparing its profiles. In the meantime, tell us what kind of support you are looking for.</p>
            <Link href="/book-session">Contact our team <ArrowRight size={15} aria-hidden="true" /></Link>
          </section>
        )}
      </div>
    </main>
  );
}
