import styles from "./CourseCategorySkeleton.module.css";

export default function CourseCategorySkeleton() {
  return (
    <div className={styles.grid} aria-busy="true" aria-label="Loading course categories">
      {[0, 1, 2].map((item) => (
        <article className={styles.card} key={item} aria-hidden="true">
          <div className={`${styles.bone} ${styles.cover}`} />
          <div className={styles.body}>
            <div className={`${styles.bone} ${styles.tagline}`} />
            <div className={`${styles.bone} ${styles.title}`} />
            <div className={`${styles.bone} ${styles.description}`} />
            <div className={`${styles.bone} ${styles.descriptionShort}`} />
            <div className={`${styles.bone} ${styles.button}`} />
          </div>
        </article>
      ))}
    </div>
  );
}
