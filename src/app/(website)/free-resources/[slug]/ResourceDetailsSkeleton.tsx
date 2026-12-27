import page from "./resource-detail.module.css";
import styles from "./ResourceDetailsSkeleton.module.css";

function Bone({ className }: { className: string }) {
  return <span className={`${styles.bone} ${className}`} />;
}

export default function ResourceDetailsSkeleton() {
  return (
    <div className={page.page} role="status" aria-label="Loading free resource">
      <div className={page.container} aria-hidden="true">
        <Bone className={styles.back} />
        <div className={page.article}>
          <div className={page.header}>
            <div className={page.pills}>
              <Bone className={styles.pill} />
              <Bone className={styles.pill} />
              <Bone className={styles.pill} />
            </div>
            <Bone className={styles.title} />
            <Bone className={styles.summary} />
            <Bone className={styles.summaryShort} />
            <div className={page.byline}>
              <Bone className={styles.meta} />
              <Bone className={styles.meta} />
              <Bone className={styles.meta} />
            </div>
          </div>

          <div className={page.actionBar}>
            <div className={page.primaryActions}>
              <Bone className={styles.action} />
              <Bone className={styles.action} />
              <Bone className={styles.action} />
            </div>
          </div>

          <div className={page.thumbnail}>
            <Bone className={styles.fill} />
          </div>
          <div className={page.viewer}>
            <Bone className={styles.fill} />
          </div>

          <div className={page.contentGrid}>
            <div className={page.prose}>
              <Bone className={styles.heading} />
              <Bone className={styles.line} />
              <Bone className={styles.line} />
              <Bone className={styles.lineShort} />
            </div>
            <div className={page.sidebar}>
              <Bone className={styles.heading} />
              <Bone className={styles.line} />
              <Bone className={styles.lineShort} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
