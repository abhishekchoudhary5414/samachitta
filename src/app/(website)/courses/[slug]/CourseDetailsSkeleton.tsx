import styles from "./CourseDetailsSkeleton.module.css";

export default function CourseDetailsSkeleton() {
  return (
    <main className={styles.page} aria-busy="true" aria-label="Loading course details">
      <section className={styles.hero}>
        <div className={styles.container}>
          <div className={styles.intro}>
            <span className={`${styles.bone} ${styles.badge}`} />
            <span className={`${styles.bone} ${styles.title}`} />
            <span className={`${styles.bone} ${styles.text}`} />
            <span className={`${styles.bone} ${styles.textShort}`} />
            <div className={styles.facts}>
              {[0, 1, 2, 3].map((item) => <span className={`${styles.bone} ${styles.fact}`} key={item} />)}
            </div>
            <span className={`${styles.bone} ${styles.action}`} />
          </div>
          <aside className={styles.booking}>
            <span className={`${styles.bone} ${styles.cover}`} />
            <span className={`${styles.bone} ${styles.price}`} />
            <span className={`${styles.bone} ${styles.enroll}`} />
            <span className={`${styles.bone} ${styles.assurance}`} />
          </aside>
        </div>
      </section>
      <nav className={styles.nav} aria-hidden="true">
        {[0, 1, 2, 3, 4].map((item) => <span className={`${styles.bone} ${styles.navItem}`} key={item} />)}
      </nav>
      <section className={styles.content}>
        <div className={styles.container}>
          <span className={`${styles.bone} ${styles.sectionTitle}`} />
          <span className={`${styles.bone} ${styles.contentLine}`} />
          <span className={`${styles.bone} ${styles.contentLine}`} />
          <span className={`${styles.bone} ${styles.contentShort}`} />
          <div className={styles.features}>
            {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.feature}`} key={item} />)}
          </div>
          <span className={`${styles.bone} ${styles.sectionTitle}`} />
          <div className={styles.modules}>
            {[0, 1, 2].map((item) => <span className={`${styles.bone} ${styles.module}`} key={item} />)}
          </div>
        </div>
      </section>
    </main>
  );
}
