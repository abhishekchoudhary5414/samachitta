import BlogCardSkeleton from "./BlogCardSkeleton";
import styles from "./BlogListingSkeleton.module.css";

export default function BlogListingSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading the SamaChitta journal">
      <header className={styles.header}>
        <span className={`${styles.bone} ${styles.eyebrow}`} />
        <span className={`${styles.bone} ${styles.title}`} />
        <span className={`${styles.bone} ${styles.description}`} />
        <div className={styles.search}>
          <span className={`${styles.bone} ${styles.searchField}`} />
          <span className={`${styles.bone} ${styles.searchButton}`} />
        </div>
        <div className={styles.chips}>
          {[0, 1, 2, 3, 4].map((item) => <span className={`${styles.bone} ${styles.chip}`} key={item} />)}
        </div>
      </header>
      <BlogCardSkeleton />
    </main>
  );
}
