import React from "react";
import Link from "next/link";
import styles from "./LegalPageLayout.module.css";

export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export default function LegalPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  sections,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated: string;
  sections: LegalSection[];
}) {
  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>{subtitle}</p>
          <p className={styles.updated}>Last updated: {lastUpdated}</p>
        </header>

        <div className={styles.card}>
          {sections.map((sec) => (
            <section key={sec.title} className={styles.section}>
              <h2 className={styles.sectionTitle}>{sec.title}</h2>
              {sec.paragraphs.map((p, idx) => (
                <p key={idx} className={styles.paragraph}>
                  {p}
                </p>
              ))}
            </section>
          ))}
        </div>

        <footer className={styles.footer}>
          <p>
            Have questions?{" "}
            <Link href="/contact" className={styles.link}>
              Contact our team
            </Link>{" "}
            or explore our{" "}
            <Link href="/courses" className={styles.link}>
              meditation courses
            </Link>
            .
          </p>
        </footer>
      </div>
    </main>
  );
}
