import styles from "./loading.module.css";

export default function Loading() {
  return (
    <div className={styles.status} role="status" aria-live="polite">
      Loading page…
    </div>
  );
}
