import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import styles from "./ApproachCard.module.css";

type Props = {
  icon: LucideIcon;
  title: string;
  featured?: boolean;
  children: ReactNode;
};

export default function ApproachCard({ icon: Icon, title, featured, children }: Props) {
  return (
    <article className={`${styles.card} ${featured ? styles.featured : ""}`}>
      <span className={styles.icon}>
        <Icon size={24} aria-hidden="true" />
      </span>
      <div>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.text}>{children}</p>
      </div>
    </article>
  );
}