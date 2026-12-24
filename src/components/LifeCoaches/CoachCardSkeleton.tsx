import styles from "./CoachCardSkeleton.module.css";

export default function CoachCardSkeleton() {
  return (
    <section className={styles.section} aria-busy="true" aria-label="Loading life coaches">
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={`${styles.bone} ${styles.eyebrow}`} />
          <span className={`${styles.bone} ${styles.heading}`} />
          <span className={`${styles.bone} ${styles.subtitle}`} />
        </header>
        <div className={styles.grid}>
          {[0, 1, 2, 3].map((item) => (
            <article className={styles.card} key={item} aria-hidden="true">
              <span className={`${styles.bone} ${styles.avatar}`} />
              <span className={`${styles.bone} ${styles.name}`} />
              <span className={`${styles.bone} ${styles.designation}`} />
              <span className={`${styles.bone} ${styles.bio}`} />
              <span className={`${styles.bone} ${styles.line}`} />
              <div className={styles.meta}>
                <span className={`${styles.bone} ${styles.metaLine}`} />
                <span className={`${styles.bone} ${styles.metaLine}`} />
              </div>
              <div className={styles.actions}>
                <span className={`${styles.bone} ${styles.action}`} />
                <span className={`${styles.bone} ${styles.action}`} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
