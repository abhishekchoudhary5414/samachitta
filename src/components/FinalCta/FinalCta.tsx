import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import styles from "./FinalCta.module.css";

export default function FinalCta() {
  return (
    <section className={styles.section}>
      <div className={`container ${styles.inner}`}>
        <h2 className={styles.title}>
          Your Transformation Begins With One Small Step.
        </h2>
        <p className={styles.subtitle}>
          Explore our self-paced online courses or schedule a 1-on-1 session to
          bring more calm, clarity, and intention into your everyday life.
        </p>
        <div className={styles.actions}>
          <Link href="/courses" className={styles.primaryLight}>
            Explore Courses
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/book-session" className={styles.secondaryOutline}>
            <Calendar size={18} aria-hidden="true" />
            Book a Session
          </Link>
        </div>
      </div>
    </section>
  );
}
