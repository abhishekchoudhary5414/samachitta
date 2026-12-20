"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  BookOpen,
  ChevronDown,
  Clock,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Search,
  Sprout,
  X,
} from "lucide-react";
import CategoryCard from "@/components/courses/CategoryCard";
import CourseCard from "@/components/courses/CourseCard";
import CourseCategories from "@/components/courses/CourseCategories";
import type { Course, CourseCategory } from "@/types/course";
import { HeroScene, LakeScene } from "./CoursesScenes";
import styles from "./courses.module.css";

const PAGE_SIZE = 6;

const DEFAULT_FILTERS = {
  search: "",
  topic: "ALL",
  level: "ALL",
  price: "ALL",
  sort: "popular",
};

type FilterKey = keyof typeof DEFAULT_FILTERS;
type Option = readonly [value: string, label: string];

const SELECTS: { key: "level" | "price" | "sort"; label: string; options: readonly Option[] }[] = [
  {
    key: "level",
    label: "Filter by difficulty level",
    options: [
      ["ALL", "All Levels"],
      ["Beginner", "Beginner"],
      ["Intermediate", "Intermediate"],
      ["Advanced", "Advanced"],
    ],
  },
  {
    key: "price",
    label: "Filter by price",
    options: [
      ["ALL", "All Prices"],
      ["FREE", "Free"],
      ["UNDER_100", "Under $100"],
      ["100_PLUS", "$100 & Above"],
    ],
  },
  {
    key: "sort",
    label: "Sort courses",
    options: [
      ["popular", "Most Popular"],
      ["newest", "Newest"],
      ["price-asc", "Price: Low to High"],
      ["price-desc", "Price: High to Low"],
    ],
  },
];

function matchesPrice(amount: number, filter: string) {
  if (filter === "FREE") return amount === 0;
  if (filter === "UNDER_100") return amount > 0 && amount < 100;
  if (filter === "100_PLUS") return amount >= 100;
  return true;
}

export default function CoursesClient({
  categories,
  courses,
  initialCategory = "ALL",
  showCategoryCards = true,
  enrolledCourseIds = [],
}: {
  categories: CourseCategory[];
  courses: Course[];
  initialCategory?: string;
  showCategoryCards?: boolean;
  enrolledCourseIds?: string[];
}) {
  const enrolledSet = useMemo(() => new Set(enrolledCourseIds), [enrolledCourseIds]);
  const searchParams = useSearchParams();
  const urlCategory = searchParams.get("category");
  const [selectedCategory, setSelectedCategory] = useState(
    urlCategory || initialCategory
  );

  useEffect(() => {
    if (urlCategory) {
      setSelectedCategory(urlCategory);
    }
  }, [urlCategory]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [paused, setPaused] = useState(false);
  const listingRef = useRef<HTMLElement | null>(null);

  const activeCategory = categories.find((c) => c.id === selectedCategory);

  const courseCounts = useMemo(() => {
    const counts = new Map<string, number>();
    courses.forEach((c) => counts.set(c.category, (counts.get(c.category) ?? 0) + 1));
    return counts;
  }, [courses]);

  // Every filter change restarts pagination
  const updateFilter = (key: FilterKey, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategory(categoryId);
    updateFilter("topic", "ALL");
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    listingRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  const resetFilters = () => {
    setSelectedCategory(initialCategory);
    setFilters(DEFAULT_FILTERS);
    setVisibleCount(PAGE_SIZE);
  };

  const filtered = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return courses
      .filter(
        (c) =>
          (c.title.toLowerCase().includes(query) ||
            c.shortDescription.toLowerCase().includes(query)) &&
          (selectedCategory === "ALL" || c.category === selectedCategory) &&
          (filters.topic === "ALL" || c.subcategory === filters.topic) &&
          (filters.level === "ALL" || c.level === filters.level) &&
          matchesPrice(c.pricing.amount, filters.price)
      )
      .sort((a, b) => {
        if (filters.sort === "price-asc") return a.pricing.amount - b.pricing.amount;
        if (filters.sort === "price-desc") return b.pricing.amount - a.pricing.amount;
        if (filters.sort === "newest") return b.createdAt.localeCompare(a.createdAt);
        return Number(b.isPopular) - Number(a.isPopular);
      });
  }, [courses, selectedCategory, filters]);

  // Removable chips for every active filter
  const chips: { id: string; label: string; clear: () => void }[] = [];
  if (selectedCategory !== initialCategory) {
    chips.push({
      id: "category",
      label: activeCategory?.name ?? "All Courses",
      clear: () => {
        setSelectedCategory(initialCategory);
        updateFilter("topic", "ALL");
      },
    });
  }
  if (filters.topic !== "ALL") {
    chips.push({ id: "topic", label: filters.topic, clear: () => updateFilter("topic", "ALL") });
  }
  if (filters.search.trim()) {
    chips.push({
      id: "search",
      label: `“${filters.search.trim()}”`,
      clear: () => updateFilter("search", ""),
    });
  }
  SELECTS.forEach(({ key, options }) => {
    if (key === "sort" || filters[key] === "ALL") return;
    chips.push({
      id: key,
      label: options.find(([value]) => value === filters[key])?.[1] ?? filters[key],
      clear: () => updateFilter(key, "ALL"),
    });
  });

  const visibleCourses = filtered.slice(0, visibleCount);

  return (
    <div className={styles.page} data-motion={paused ? "paused" : "play"}>
      <section className={styles.hero}>
        <HeroScene />

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className={styles.motionToggle}
          aria-label={paused ? "Play background animation" : "Pause background animation"}
        >
          {paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
        </button>

        <div className="container">
          <span className="sectionEyebrow">Online Academy</span>
          <h1 className={styles.heroTitle}>
            {activeCategory?.name ?? "Online Meditation & Manifestation Courses"}
          </h1>
          <p className={styles.heroSubtitle}>
            {activeCategory?.description ??
              "Explore guided learning paths for calm, clarity, and intentional growth, from anywhere in the United States."}
          </p>
          <a href="#course-list" className={`btnPrimary ${styles.button} ${styles.cta}`}>
            Find Your Course
            <ArrowDown size={18} aria-hidden="true" />
          </a>

          <ul className={styles.facts}>
            <li className={styles.fact}>
              <BookOpen size={16} aria-hidden="true" />
              {courses.length} courses
            </li>
            <li className={styles.fact}>
              <Layers size={16} aria-hidden="true" />
              {categories.length} learning paths
            </li>
            <li className={styles.fact}>
              <Clock size={16} aria-hidden="true" />
              Learn at your own pace
            </li>
          </ul>
        </div>
      </section>

      <section id="course-list" ref={listingRef} className={`section ${styles.catalog}`}>
        <div className="container">
          <div className="sectionHeader">
            <span className="sectionEyebrow" role="status">
              {filtered.length} {filtered.length === 1 ? "Course" : "Courses"} Available
            </span>
            <h2 className="sectionTitle">
              {activeCategory ? `${activeCategory.name} Courses` : "All Courses"}
            </h2>
          </div>

          <CourseCategories
            categories={categories}
            selectedCategory={selectedCategory}
            onSelect={handleSelectCategory}
          />

          {activeCategory && (
            <div className={styles.topicPills} role="group" aria-label="Filter by topic">
              {["ALL", ...activeCategory.topics].map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => updateFilter("topic", topic)}
                  aria-pressed={filters.topic === topic}
                  className={styles.topicPill}
                >
                  {topic === "ALL" ? "All Topics" : topic}
                </button>
              ))}
            </div>
          )}

          <div className={styles.filtersBar} role="search">
            <div className={styles.searchWrap}>
              <Search size={18} className={styles.fieldIcon} aria-hidden="true" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className={`${styles.control} ${styles.searchControl}`}
              />
            </div>

            {SELECTS.map(({ key, label, options }) => (
              <div key={key} className={styles.selectWrap}>
                <select
                  value={filters[key]}
                  onChange={(e) => updateFilter(key, e.target.value)}
                  aria-label={label}
                  className={`${styles.control} ${styles.selectControl}`}
                >
                  {options.map(([value, text]) => (
                    <option key={value} value={value}>
                      {text}
                    </option>
                  ))}
                </select>
                <ChevronDown size={18} className={`${styles.fieldIcon} ${styles.selectIcon}`} aria-hidden="true" />
              </div>
            ))}
          </div>

          {chips.length > 0 && (
            <div className={styles.chips} aria-label="Active filters">
              {chips.map(({ id, label, clear }) => (
                <button
                  key={id}
                  type="button"
                  onClick={clear}
                  className={styles.chip}
                  aria-label={`Remove filter: ${label}`}
                >
                  {label}
                  <X size={14} aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={resetFilters} className={styles.clearAll}>
                Clear all
              </button>
            </div>
          )}

          {visibleCourses.length === 0 ? (
            <div className={styles.empty}>
              <Sprout size={36} aria-hidden="true" />
              <p>No courses match your current filters. Try a broader search or clear them to see everything.</p>
              <button type="button" onClick={resetFilters} className={`btnSecondary ${styles.button}`}>
                <RotateCcw size={17} aria-hidden="true" />
                Clear Filters
              </button>
            </div>
          ) : (
            <>
            <div className={styles.grid}>
              {visibleCourses.slice(0, visibleCount).map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  isEnrolled={enrolledSet.has(course.id)}
                />
              ))}
            </div>
            {visibleCourses.length > visibleCount && (
              <div style={{ display: "flex", justifyContent: "center", marginTop: "2rem" }}>
                <button
                  type="button"
                  className="btnPrimary"
                  onClick={() => setVisibleCount((c) => c + 9)}
                >
                  Show More ({visibleCourses.length - visibleCount} remaining)
                </button>
              </div>
            )}
            </>
          )}

          {visibleCount < filtered.length && (
            <div className={styles.loadMoreWrap}>
              <p className={styles.progress}>
                Showing {visibleCourses.length} of {filtered.length}
              </p>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className={`btnSecondary ${styles.button}`}
              >
                Load More Courses
                <ChevronDown size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </section>

      <div className={styles.lake}>
        <LakeScene />
      </div>
    </div>
  );
}