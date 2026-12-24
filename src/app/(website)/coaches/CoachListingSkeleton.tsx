import styles from "./CoachListingSkeleton.module.css";

export default function CoachListingSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading life coaches">
      <div className={styles.container}>
        <div className={`${styles.bone} ${styles.breadcrumb}`} />
        <header className={styles.header}>
          <span className={`${styles.bone} ${styles.title}`} />
          <span className={`${styles.bone} ${styles.description}`} />
          <span className={`${styles.bone} ${styles.descriptionShort}`} />
        </header>
        <div className={styles.grid}>
          {[0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
            <article className={styles.card} key={item} aria-hidden="true">
              <span className={`${styles.bone} ${styles.avatar}`} />
              <span className={`${styles.bone} ${styles.name}`} />
              <span className={`${styles.bone} ${styles.role}`} />
              <span className={`${styles.bone} ${styles.bio}`} />
              <span className={`${styles.bone} ${styles.bioShort}`} />
              <div className={styles.actions}>
                <span className={`${styles.bone} ${styles.action}`} />
                <span className={`${styles.bone} ${styles.action}`} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
