import Link from "next/link";
import { ArrowRight, Compass, Leaf, Sparkles, Sun } from "lucide-react";
import styles from "./PractitionerIntro.module.css";

const focusAreas = [
  { icon: Leaf, label: "Inner stillness" },
  { icon: Sun, label: "Clarity" },
  { icon: Compass, label: "Intentional living" },
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

export default function PractitionerIntro() {
  return (
    <section
      className={`section ${styles.section}`}
      aria-labelledby="practitioner-intro-heading"
    >
      <div className={`container ${styles.grid}`}>
        <div className={styles.portraitWrap}>
          <figure className={styles.portrait}>
            <div className={styles.mandalaBox} aria-hidden="true">
              <svg
                className={styles.mandala}
                viewBox="0 0 240 240"
                focusable="false"
              >
                <circle cx="120" cy="120" r="116" />
                <circle cx="120" cy="120" r="84" />
                {PETAL_ANGLES.map((angle) => (
                  <ellipse
                    key={angle}
                    cx="120"
                    cy="66"
                    rx="26"
                    ry="46"
                    transform={`rotate(${angle} 120 120)`}
                  />
                ))}
              </svg>
            </div>

            <span className={styles.medallion} aria-hidden="true">
              <Sparkles size={34} className={styles.medallionIcon} />
            </span>

            <figcaption className={styles.caption}>
              <span className={styles.name}>Elena Vance</span>
              <span className={styles.role}>
                Meditation &amp; Manifestation Teacher
              </span>
            </figcaption>
          </figure>
        </div>

        <div className={styles.content}>
          <span className="sectionEyebrow">Meet Your Guide</span>
          <h2 id="practitioner-intro-heading" className="sectionTitle">
            Grounded Meditation Guidance for Mindful Transformation
          </h2>
          <p className={styles.lead}>
            Welcome. I&apos;m Elena Vance, a meditation and manifestation
            practitioner dedicated to helping people across the United States
            cultivate inner stillness, clarity, and intentional living.
          </p>

          <ul className={styles.focus} aria-label="What I help you cultivate">
            {focusAreas.map(({ icon: Icon, label }) => (
              <li key={label}>
                <Icon size={16} aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>

          <p className={styles.text}>
            My teaching philosophy blends approachable mindfulness practices
            with practical self-reflection. Rather than offering rigid rules or
            unrealistic promises, I focus on helping you build a calm,
            sustainable daily rhythm that supports your personal growth.
          </p>

          <Link href="/about" className={`btnSecondary ${styles.cta}`}>
            Read More About My Approach
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}