import styles from "./CourseListingSkeleton.module.css";

export default function CourseListingSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading courses">
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={`${styles.bone} ${styles.eyebrow}`} />
          <span className={`${styles.bone} ${styles.heroTitle}`} />
          <span className={`${styles.bone} ${styles.heroText}`} />
          <span className={`${styles.bone} ${styles.heroTextShort}`} />
          <span className={`${styles.bone} ${styles.cta}`} />
          <div className={styles.facts}>
            {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.fact}`} key={item} />)}
          </div>
        </div>
      </section>
      <section className={styles.catalog}>
        <div className={styles.container}>
          <header className={styles.heading}>
            <span className={`${styles.bone} ${styles.eyebrow}`} />
            <span className={`${styles.bone} ${styles.catalogTitle}`} />
          </header>
          <div className={styles.categories}>
            {[0, 1, 2, 3].map((item) => <span className={`${styles.bone} ${styles.category}`} key={item} />)}
          </div>
          <div className={styles.filters}>
            {[0, 1, 2, 3].map((item) => <span className={`${styles.bone} ${styles.filter}`} key={item} />)}
          </div>
          <div className={styles.grid}>
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <article className={styles.card} key={item} aria-hidden="true">
                <span className={`${styles.bone} ${styles.image}`} />
                <div className={styles.cardBody}>
                  <span className={`${styles.bone} ${styles.tag}`} />
                  <span className={`${styles.bone} ${styles.cardTitle}`} />
                  <span className={`${styles.bone} ${styles.cardText}`} />
                  <span className={`${styles.bone} ${styles.cardTextShort}`} />
                  <span className={`${styles.bone} ${styles.cardAction}`} />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
