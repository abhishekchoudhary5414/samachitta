import styles from "./PathIllustration.module.css";

/* Decorative: a winding path to sunrise. Each dot lights up with its pillar. */
export default function PathIllustration() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 400 250"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.rings}>
        <path d="M142 100a58 58 0 0 1 116 0" />
        <path d="M118 100a82 82 0 0 1 164 0" />
        <path d="M94 100a106 106 0 0 1 212 0" />
      </g>
      <path className={styles.sun} d="M164 100a36 36 0 0 1 72 0Z" />
      <path className={styles.line} d="M0 100H400" />
      <path className={styles.hill} d="M0 156Q60 112 132 138M270 132Q338 108 400 150" />
      <path
        className={styles.trail}
        d="M70 232C180 244 300 204 214 166C130 134 168 118 200 100"
      />
      <circle className={`${styles.node} ${styles.presence}`} cx="70" cy="232" r="8" />
      <circle className={`${styles.node} ${styles.intention}`} cx="214" cy="166" r="8" />
      <circle className={`${styles.node} ${styles.growth}`} cx="200" cy="100" r="8" />
    </svg>
  );
}