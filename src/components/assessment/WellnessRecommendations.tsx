"use client";

import React from "react";
import Link from "next/link";
import SpaOutlinedIcon from "@mui/icons-material/SpaOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import styles from "./WellnessRecommendations.module.css";

export interface RecommendationItem {
  category: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}

interface WellnessRecommendationsProps {
  recommendations: RecommendationItem[];
}

export default function WellnessRecommendations({
  recommendations,
}: WellnessRecommendationsProps) {
  return (
    <section
      className={styles.section}
      aria-labelledby="recommendations-heading"
    >
      <div className={styles.header}>
        <SpaOutlinedIcon className={styles.headerIcon} />
        <h2 id="recommendations-heading" className={styles.heading}>
          Personalized Recommendations
        </h2>
      </div>
      <p className={styles.subtitle}>
        Based on your responses, these gentle practices may support your
        everyday well-being.
      </p>

      <div className={styles.grid}>
        {recommendations.map((rec) => (
          <div key={rec.category} className={styles.card}>
            <span className={styles.tag}>{rec.category}</span>
            <h3 className={styles.cardTitle}>{rec.title}</h3>
            <p className={styles.cardDesc}>{rec.description}</p>
            <Link href={rec.actionHref} className={styles.cardLink}>
              <span>{rec.actionLabel}</span>
              <ArrowForwardIcon className={styles.linkIcon} />
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}
