import styles from "./HomeSectionSkeleton.module.css";

type SkeletonKind = "coaches" | "social";

const labels: Record<SkeletonKind, string> = {
  coaches: "Loading life coaches",
  social: "Loading social media posts",
};

export default function HomeSectionSkeleton({ kind }: { kind: SkeletonKind }) {
  return (
    <section
      className={`${styles.section} ${styles[kind]}`}
      aria-busy="true"
      aria-label={labels[kind]}
    >
      <div className={styles.container}>
        <div className={styles.heading}>
          <span className={`${styles.shape} ${styles.eyebrow}`} />
          <span className={`${styles.shape} ${styles.title}`} />
          <span className={`${styles.shape} ${styles.subtitle}`} />
        </div>
        <div className={styles.grid}>
          {[0, 1, 2].map((item) => (
            <div className={styles.card} key={item}>
              <span className={`${styles.shape} ${styles.media}`} />
              <span className={`${styles.shape} ${styles.line}`} />
              <span className={`${styles.shape} ${styles.lineShort}`} />
              <span className={`${styles.shape} ${styles.action}`} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
