import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Compass, Heart, Sparkles } from "lucide-react";
import ApproachCard from "./ApproachCard";
import LotusArt from "./LotusArt";
import MissionCta from "./MissionCta";
import styles from "./About.module.css";

export const metadata: Metadata = {
  title: "About Elena Vance | Meditation & Manifestation Teacher",
  description:
    "Meet Elena Vance, a meditation teacher and manifestation coach offering beginner-friendly courses and 1-on-1 sessions for clients across the US.",
};

export default function AboutPage() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="about-title">
        <div className={`container ${styles.heroGrid}`}>
          <div>
            <span className="sectionEyebrow">About the Practitioner</span>
            <h1 id="about-title" className={styles.title}>
              Mindful Living, Grounded Manifestation
            </h1>
            <p className={styles.subtitle}>
              I’m Elena Vance, a meditation and manifestation teacher. I help
              people across the United States find inner calm, emotional
              clarity, and a clear sense of purpose.
            </p>
            <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
              Explore Online Courses
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
          <LotusArt />
        </div>
      </section>

      <section className="section" aria-labelledby="approach-title">
        <div className="container">
          <h2 id="approach-title" className={styles.heading}>
            My Story and Approach to Mindfulness
          </h2>
          <div className={styles.cards}>
            <ApproachCard icon={Sparkles} title="Personal Journey" featured>
              Like many people, I spent years pulled in every direction: busy on
              the outside, disconnected within. Daily meditation and intentional
              journaling changed how I relate to stress, find clarity, and
              choose my direction.
            </ApproachCard>
            <ApproachCard icon={Heart} title="Meditation Philosophy">
              You don’t need to empty your mind or do it perfectly. Meditation
              is a gentle, consistent space to notice your thoughts, settle your
              nervous system, and come back to the present.
            </ApproachCard>
            <ApproachCard icon={Compass} title="Manifestation Approach">
              Clear intention works best with aligned daily action. We loosen
              self-limiting patterns and build habits that reflect the life you
              want, without unrealistic promises.
            </ApproachCard>
            <ApproachCard icon={BookOpen} title="Teaching Methodology">
              Every course and 1-on-1 session is structured, practical, and
              beginner-friendly, with guided audio, reflective exercises, and
              supportive accountability.
            </ApproachCard>
          </div>
        </div>
        <MissionCta />
      </section>
    </>
  );
}