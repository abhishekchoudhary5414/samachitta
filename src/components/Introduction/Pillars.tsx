import { ChevronDown, Compass, Heart, Sun } from "lucide-react";
import styles from "./Pillars.module.css";

const pillars = [
  {
    id: "presence",
    icon: Heart,
    title: "Mindful Presence",
    text: "Quiet the mental noise with simple mindfulness practices that bring you back to steady awareness.",
  },
  {
    id: "intention",
    icon: Compass,
    title: "Intentional Living",
    text: "Use manifestation and reflection to line up your daily choices with what truly matters to you.",
  },
  {
    id: "growth",
    icon: Sun,
    title: "Grounded Growth",
    text: "Build personal growth habits with practical tools that fit real life, from your commute to bedtime.",
  },
];

export default function Pillars() {
  return (
    <div className={styles.list}>
      {pillars.map(({ id, icon: Icon, title, text }, index) => (
        <details
          key={id}
          className={styles.pillar}
          name="serena-pillars"
          data-pillar={id}
          open={index === 0}
        >
          <summary className={styles.summary}>
            <span className={styles.iconWrap}>
              <Icon size={20} aria-hidden="true" />
            </span>
            <h3 className={styles.heading}>{title}</h3>
            <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
          </summary>
          <p className={styles.text}>{text}</p>
        </details>
      ))}
    </div>
  );
}