import ResourceCardSkeleton from "./ResourceCardSkeleton";
import styles from "./ResourceListingSkeleton.module.css";

export default function ResourceListingSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading free resources">
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <span className={`${styles.bone} ${styles.eyebrow}`} />
          <span className={`${styles.bone} ${styles.title}`} />
          <span className={`${styles.bone} ${styles.description}`} />
          <span className={`${styles.bone} ${styles.descriptionShort}`} />
          <span className={`${styles.bone} ${styles.search}`} />
          <div className={styles.stats}>
            {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.stat}`} key={item} />)}
          </div>
        </div>
      </section>
      <section className={styles.library}>
        <div className={styles.filters}>
          {[0, 1, 2, 3, 4].map((item) => <span className={`${styles.bone} ${styles.filter}`} key={item} />)}
        </div>
        <div className={styles.toolbar}>
          <span className={`${styles.bone} ${styles.resultCount}`} />
          <span className={`${styles.bone} ${styles.sort}`} />
        </div>
        <div className={styles.grid}>
          {[0, 1, 2, 3, 4, 5].map((item) => <ResourceCardSkeleton key={item} />)}
        </div>
      </section>
    </main>
  );
}
