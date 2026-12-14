import styles from "./LotusArt.module.css";

const petals = [
  "M180 240C135 195 135 125 180 70C225 125 225 195 180 240Z",
  "M180 240C125 232 92 185 96 118C145 135 178 180 180 240Z",
  "M180 240C235 232 268 185 264 118C215 135 182 180 180 240Z",
  "M180 240C120 260 65 235 40 182C100 170 155 195 180 240Z",
  "M180 240C240 260 295 235 320 182C260 170 205 195 180 240Z",
];

export default function LotusArt() {
  return (
    <svg className={styles.art} viewBox="0 0 360 320" aria-hidden="true" focusable="false">
      <circle className={styles.halo} cx="180" cy="150" r="130" />
      <circle className={styles.orbit} cx="180" cy="150" r="112" />
      <circle className={styles.sun} cx="180" cy="150" r="48" />
      {petals.map((d) => (
        <path key={d} className={styles.petal} d={d} pathLength={1} />
      ))}
      <path className={styles.water} d="M80 268Q180 292 280 268M120 290Q180 304 240 290" />
    </svg>
  );
}