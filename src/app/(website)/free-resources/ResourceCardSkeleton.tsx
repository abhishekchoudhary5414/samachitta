import styles from "./ResourceCardSkeleton.module.css";

export default function ResourceCardSkeleton() {
  return (
    <article className={styles.card} aria-hidden="true">
      <div className={`${styles.bone} ${styles.image}`} />
      <div className={styles.body}>
        <div className={`${styles.bone} ${styles.pill}`} />
        <div className={`${styles.bone} ${styles.title}`} />
        <div className={`${styles.bone} ${styles.description}`} />
        <div className={`${styles.bone} ${styles.descriptionShort}`} />
        <div className={styles.stats}>
          <div className={`${styles.bone} ${styles.stat}`} />
          <div className={`${styles.bone} ${styles.stat}`} />
        </div>
        <div className={styles.footer}>
          <div className={`${styles.bone} ${styles.date}`} />
          <div className={`${styles.bone} ${styles.button}`} />
        </div>
      </div>
    </article>
  );
}
