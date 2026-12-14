import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styles from "./MissionCta.module.css";

export default function MissionCta() {
  return (
    <div className="container">
      <div className={styles.box}>
        <h2 className={styles.title}>Mission &amp; Vision</h2>
        <p className={styles.text}>
          Our mission is to make grounded meditation and personal growth
          accessible to busy professionals, creatives, and seekers across the
          United States, so you can lead a calmer, more aligned life.
        </p>
        <div className={styles.row}>
          <Link href="/courses" className={`btnPrimary ${styles.button}`}>
            Explore Online Courses
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/book-session" className={`btnSecondary ${styles.button}`}>
            Book a 1-on-1 Session
          </Link>
        </div>
      </div>
    </div>
  );
}