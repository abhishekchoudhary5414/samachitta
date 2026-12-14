import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PathIllustration from "./PathIllustration";
import Pillars from "./Pillars";
import styles from "./Introduction.module.css";

export default function Introduction() {
  return (
    <section
      className={`section ${styles.section}`}
      aria-labelledby="introduction-title"
    >
      <div className={`container ${styles.grid}`}>
        <div className={styles.content}>
          <span className="sectionEyebrow">Our Philosophy</span>
          <h2 id="introduction-title" className={`sectionTitle ${styles.title}`}>
            Guided Meditation and Manifestation for a Life That Feels Like Yours
          </h2>
          <p className={styles.lead}>
            Busy days can leave you running on autopilot. Mindfulness gives you
            a way back to calm, clarity, and a sense of what you actually want.
          </p>
          <p className={styles.paragraph}>
            At Samachitta, gentle guided meditation meets grounded mindset
            coaching. You’ll practice easing overwhelm, building emotional
            resilience, and setting intentions you can act on. Manifestation
            here isn’t wishful thinking. It’s personal growth, one clear choice
            at a time.
          </p>
          <Link href="/about" className={`btnSecondary ${styles.cta}`}>
            Discover My Story
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>

        <div className={styles.visual} data-visual>
          <PathIllustration />
          <Pillars />
        </div>
      </div>
    </section>
  );
}