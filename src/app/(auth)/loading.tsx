import styles from "./loading.module.css";

export default function Loading() {
  return <div className={styles.status} role="status">Preparing account…</div>;
}
