"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowDown, RotateCcw, Search } from "lucide-react";
import CategoryCard from "@/components/courses/CategoryCard";
import CourseCard from "@/components/courses/CourseCard";
import CourseCategories from "@/components/courses/CourseCategories";
import type { Course, CourseCategory } from "@/types/course";
import styles from "./courses.module.css";

const PAGE_SIZE = 6;

const DEFAULT_FILTERS = {
  search: "",
  topic: "ALL",
  level: "ALL",
  price: "ALL",
  sort: "popular",
};

const SELECTS = [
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
] as const;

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
}: {
  categories: CourseCategory[];
  courses: Course[];
  featuredCourses?: Course[];
  initialCategory?: string;
  showCategoryCards?: boolean;
}) {
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const listingRef = useRef<HTMLElement | null>(null);

  const activeCategory = categories.find((c) => c.id === selectedCategory);

  // Every filter change restarts pagination
  const updateFilter = (key: keyof typeof DEFAULT_FILTERS, value: string) => {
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

  const visibleCourses = filtered.slice(0, visibleCount);

  return (
    <>
      <section className={styles.hero}>
        <svg className={styles.heroArt} viewBox="0 0 800 300" aria-hidden="true" focusable="false">
          <path d="M280 300a120 120 0 0 1 240 0M220 300a180 180 0 0 1 360 0M150 300a250 250 0 0 1 500 0M70 300a330 330 0 0 1 660 0" />
        </svg>
        <div className="container">
          <span className="sectionEyebrow">Online Academy</span>
          <h1 className={styles.heroTitle}>
            {activeCategory?.name ?? "Online Meditation & Manifestation Courses"}
          </h1>
          <p className={styles.heroSubtitle}>
            {activeCategory?.description ??
              "Explore guided learning paths for calm, clarity, and intentional growth, from anywhere in the United States."}
          </p>
          <a href="#course-list" className={`btnPrimary ${styles.button}`}>
            Find Your Course
            <ArrowDown size={18} aria-hidden="true" />
          </a>
        </div>
      </section>

      {showCategoryCards && (
        <section className="section sectionLight">
          <div className="container">
            <div className="sectionHeader">
              <span className="sectionEyebrow">Learning Paths</span>
              <h2 className="sectionTitle">Choose Your Path</h2>
            </div>
            <div className={styles.categoryGrid}>
              {categories.map((cat) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  courseCount={courses.filter((c) => c.category === cat.id).length}
                  isActive={selectedCategory === cat.id}
                  onSelect={handleSelectCategory}
                />
              ))}
            </div>
          </div>
        </section>
      )}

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
              <Search size={18} className={styles.searchIcon} aria-hidden="true" />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder="Search courses..."
                aria-label="Search courses"
                className={styles.control}
              />
            </div>

            {SELECTS.map(({ key, label, options }) => (
              <select
                key={key}
                value={filters[key]}
                onChange={(e) => updateFilter(key, e.target.value)}
                aria-label={label}
                className={styles.control}
              >
                {options.map(([value, text]) => (
                  <option key={value} value={value}>
                    {text}
                  </option>
                ))}
              </select>
            ))}
          </div>

          {visibleCourses.length === 0 ? (
            <div className={styles.empty}>
              <p>No courses match your current filters.</p>
              <button type="button" onClick={resetFilters} className={`btnSecondary ${styles.button}`}>
                <RotateCcw size={17} aria-hidden="true" />
                Clear Filters
              </button>
            </div>
          ) : (
            <div className={styles.grid}>
              {visibleCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}

          {visibleCount < filtered.length && (
            <div className={styles.loadMoreWrap}>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className={`btnSecondary ${styles.button}`}
              >
                Load More Courses
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}