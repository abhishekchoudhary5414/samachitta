import styles from "./SocialMediaSkeleton.module.css";

export default function SocialMediaSkeleton() {
  return (
    <section className={styles.section} aria-busy="true" aria-label="Loading social media posts">
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={`${styles.bone} ${styles.ornament}`} />
          <span className={`${styles.bone} ${styles.heading}`} />
          <span className={`${styles.bone} ${styles.description}`} />
        </header>
        <div className={styles.tabs} aria-hidden="true">
          {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.tab}`} key={item} />)}
        </div>
        <div className={styles.groupHeading} aria-hidden="true">
          <span className={`${styles.bone} ${styles.groupTitle}`} />
          <span className={`${styles.bone} ${styles.viewAll}`} />
        </div>
        <div className={styles.grid}>
          {[0, 1, 2, 3].map((item) => (
            <article className={styles.card} key={item} aria-hidden="true">
              <span className={`${styles.bone} ${styles.thumbnail}`} />
              <div className={styles.cardBody}>
                <span className={`${styles.bone} ${styles.postTitle}`} />
                <span className={`${styles.bone} ${styles.postDescription}`} />
                <span className={`${styles.bone} ${styles.postShort}`} />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
