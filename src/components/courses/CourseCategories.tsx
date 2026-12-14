"use client";

import {
  Flower2,
  Sparkles,
  Sun,
  Heart,
  Eye,
  Wind,
  Compass,
  Moon,
  type LucideIcon,
} from "lucide-react";
import type { CourseCategory } from "@/types/course";
import styles from "./CourseCategories.module.css";

const ICON_MAP: Record<string, LucideIcon> = {
  Flower2,
  Sparkles,
  Sun,
  Heart,
  Eye,
  Wind,
  Compass,
  Moon,
};

interface CourseCategoriesProps {
  categories: CourseCategory[];
  selectedCategory: string;
  onSelect: (categoryId: string) => void;
}

export default function CourseCategories({
  categories,
  selectedCategory,
  onSelect,
}: CourseCategoriesProps) {
  return (
    <div className={styles.wrap} role="tablist" aria-label="Course categories">
      <button
        type="button"
        role="tab"
        aria-selected={selectedCategory === "ALL"}
        onClick={() => onSelect("ALL")}
        className={selectedCategory === "ALL" ? styles.pillActive : styles.pill}
      >
        All Courses
      </button>

      {categories.map((cat) => {
        const Icon = ICON_MAP[cat.icon] || Sparkles;
        const active = selectedCategory === cat.id;
        return (
          <button
            key={cat.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(cat.id)}
            className={active ? styles.pillActive : styles.pill}
          >
            <Icon size={15} aria-hidden="true" />
            <span>{cat.name}</span>
          </button>
        );
      })}
    </div>
  );
}
