import styles from "./BlogCardSkeleton.module.css";

export default function BlogCardSkeleton() {
  return (
    <div className={styles.grid} role="status" aria-label="Loading articles" aria-busy="true">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <article className={styles.card} key={item} aria-hidden="true">
          <div className={`${styles.bone} ${styles.media}`} />
          <div className={styles.body}>
            <div className={`${styles.bone} ${styles.meta}`} />
            <div className={`${styles.bone} ${styles.title}`} />
            <div className={`${styles.bone} ${styles.text}`} />
            <div className={`${styles.bone} ${styles.text}`} />
            <div className={`${styles.bone} ${styles.textShort}`} />
            <div className={styles.footer}>
              <div className={`${styles.bone} ${styles.readMore}`} />
              <div className={`${styles.bone} ${styles.like}`} />
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
