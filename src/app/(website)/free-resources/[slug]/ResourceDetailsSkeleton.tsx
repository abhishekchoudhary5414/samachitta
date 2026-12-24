import styles from "./ResourceDetailsSkeleton.module.css";

export default function ResourceDetailsSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading free resource">
      <div className={styles.container}>
        <span className={`${styles.bone} ${styles.back}`} />
        <article className={styles.article}>
          <header className={styles.header}>
            <div className={styles.pills}>
              <span className={`${styles.bone} ${styles.pill}`} />
              <span className={`${styles.bone} ${styles.pillShort}`} />
            </div>
            <span className={`${styles.bone} ${styles.title}`} />
            <span className={`${styles.bone} ${styles.titleShort}`} />
            <span className={`${styles.bone} ${styles.summary}`} />
            <div className={styles.metadata}>
              {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.meta}`} key={item} />)}
            </div>
          </header>
          <span className={`${styles.bone} ${styles.thumbnail}`} />
          <span className={`${styles.bone} ${styles.viewer}`} />
          <div className={styles.actions}>
            <span className={`${styles.bone} ${styles.action}`} />
            <span className={`${styles.bone} ${styles.action}`} />
            <span className={`${styles.bone} ${styles.action}`} />
          </div>
          <div className={styles.content}>
            <span className={`${styles.bone} ${styles.sectionTitle}`} />
            <span className={`${styles.bone} ${styles.line}`} />
            <span className={`${styles.bone} ${styles.line}`} />
            <span className={`${styles.bone} ${styles.lineShort}`} />
            <span className={`${styles.bone} ${styles.sectionTitle}`} />
            <span className={`${styles.bone} ${styles.line}`} />
            <span className={`${styles.bone} ${styles.lineShort}`} />
          </div>
        </article>
      </div>
    </main>
  );
}
