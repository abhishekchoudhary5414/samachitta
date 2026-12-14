export type PricingType = "one-time" | "monthly" | "annual" | "free";

export type CourseLevel = "Beginner" | "Intermediate" | "Advanced";

export interface CourseCategory {
  id: string;
  name: string;
  slug: string;
  tagline: string;
  description: string;
  image: string;
  icon: string;
  topics: string[];
  seo: {
    metaTitle: string;
    metaDescription: string;
  };
}

export interface CourseInstructor {
  name: string;
  designation: string;
  image: string;
  bio: string;
}

export interface CoursePricing {
  type: PricingType;
  amount: number; // in USD dollars, e.g. 29 or 19.99 or 0
  currency: "USD";
  originalAmount?: number;
  discount?: number; // percentage, e.g. 41
}

export interface CourseLesson {
  title: string;
  type: "video" | "audio" | "workbook" | "reading" | "exercise";
  duration: string;
  isPreview: boolean;
  description?: string;
  whatYouWillLearn?: string[];
  whatThisClassProvides?: string[];
  howItHelps?: string;
  activity?: string;
}

export interface CourseModule {
  title: string;
  description?: string;
  duration?: string;
  lessons: CourseLesson[];
}

export interface CourseFAQ {
  question: string;
  answer: string;
}

export interface CourseSEO {
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  category: string; // matches CourseCategory.id
  subcategory: string;
  thumbnail: string;
  format: "Self-paced" | "Live";
  shortDescription: string;
  description: string;
  instructor: CourseInstructor;
  pricing: CoursePricing;
  duration: string;
  totalLessons: number;
  level: CourseLevel;
  language: string;
  accessType: string;
  features: string[];
  learningOutcomes: string[];
  benefits?: Array<{ title: string; description: string }>;
  audience?: string[];
  safetyNote?: string;
  requirements: string[];
  modules: CourseModule[];
  faqs: CourseFAQ[];
  isFeatured: boolean;
  isPopular: boolean;
  isPublished: boolean;
  createdAt: string;
  seo: CourseSEO;
}

export interface CoursesData {
  categories: CourseCategory[];
  courses: Course[];
}

export interface MembershipPlan {
  id: string;
  name: string;
  slug: string;
  interval: "month" | "year";
  price: number;
  currency: "USD";
  badge?: string;
  description: string;
  benefits: string[];
  isPopular: boolean;
}

export interface MembershipData {
  title: string;
  subtitle: string;
  plans: MembershipPlan[];
}
