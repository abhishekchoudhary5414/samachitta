import styles from "./Clouds.module.css";

const CLOUDS = [1, 2, 3, 4, 5] as const;

export default function Clouds() {
  return (
    <>
      {CLOUDS.map((n) => (
        // The full-width track moves, so each cloud crosses the whole hero.
        <div key={n} className={`${styles.track} ${styles[`cloud${n}`]}`}>
          <svg className={styles.cloud} viewBox="0 0 200 100">
            <path
              className={styles.shade}
              d="M30 90C10 90 2 76 8 64C13 53 26 50 36 54C36 32 56 18 76 24C86 4 124 2 138 28C158 22 178 36 174 56C190 56 198 66 196 76C194 86 184 90 172 90Z"
            />
            <path
              className={styles.puff}
              d="M32 82C16 82 10 72 15 63C20 55 30 53 40 58C38 38 56 24 76 31C86 12 120 10 132 36C150 28 170 40 166 62C180 60 190 68 187 75C184 81 176 82 166 82Z"
            />
          </svg>
        </div>
      ))}
    </>
  );
}