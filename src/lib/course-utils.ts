import coursesDataJson from "@/data/courses.json";
import type {
  Course,
  CourseCategory,
  CoursesData,
} from "@/types/course";

const coursesData = coursesDataJson as CoursesData;

export function getAllCategories(): CourseCategory[] {
  return coursesData.categories;
}

export function getPublishedCourses(): Course[] {
  return coursesData.courses.filter((c) => c.isPublished);
}

export function getFeaturedCourses(): Course[] {
  return getPublishedCourses().filter((c) => c.isFeatured);
}

export function getCourseBySlug(slug: string): Course | undefined {
  return getPublishedCourses().find((c) => c.slug === slug);
}

export function getCategoryById(id: string): CourseCategory | undefined {
  return coursesData.categories.find((cat) => cat.id === id);
}

export function getRelatedCourses(course: Course, limit = 3): Course[] {
  return getPublishedCourses()
    .filter((c) => c.id !== course.id)
    .sort((a, b) => (a.category === course.category ? -1 : b.category === course.category ? 1 : 0))
    .slice(0, limit);
}

export function formatCoursePrice(amount: number, type?: string): string {
  if (type === "free" || amount === 0) return "Free";
  const hasCents = amount % 1 !== 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: hasCents ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(amount);
}
