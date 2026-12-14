"use client";

import Image from "next/image";
import { ArrowRight, BookOpen } from "lucide-react";
import type { CourseCategory } from "@/types/course";
import styles from "./CategoryCard.module.css";

interface CategoryCardProps {
  category: CourseCategory;
  courseCount: number;
  isActive: boolean;
  onSelect: (categoryId: string) => void;
}

export default function CategoryCard({
  category,
  courseCount,
  isActive,
  onSelect,
}: CategoryCardProps) {
  return (
    <article className={isActive ? styles.cardActive : styles.card}>
      <div className={styles.imageWrap}>
        <Image
          src={category.image}
          alt={category.name}
          fill
          sizes="(max-width: 768px) 100vw, 33vw"
          className={styles.image}
        />
        <div className={styles.overlay} />
        <span className={styles.tagline}>{category.tagline}</span>
      </div>

      <div className={styles.body}>
        <div className={styles.topMeta}>
          <span className={styles.count}>
            <BookOpen size={14} aria-hidden="true" />
            {courseCount} {courseCount === 1 ? "Course" : "Courses"}
          </span>
        </div>

        <h3 className={styles.title}>{category.name}</h3>
        <p className={styles.desc}>{category.description}</p>

        <ul className={styles.topics}>
          {category.topics.map((topic) => (
            <li key={topic}>{topic}</li>
          ))}
        </ul>

        <button
          type="button"
          onClick={() => onSelect(category.id)}
          className={isActive ? "btnPrimary" : "btnSecondary"}
        >
          Explore Courses
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
