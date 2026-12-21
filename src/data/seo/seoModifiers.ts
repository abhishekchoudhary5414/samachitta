export type SeoModifier = {
  slug: string;
  label: string;
  intent: "commercial" | "transactional" | "informational";
  requiresEvidence: boolean;
  createLandingPage: boolean;
  safeFraming: string;
};

// Search language is not a business claim. Ranking terms must always be framed as guidance.
export const seoModifiers: SeoModifier[] = [
  { slug: "best", label: "Best", intent: "commercial", requiresEvidence: true, createLandingPage: true, safeFraming: "How to choose a course that fits your needs" },
  { slug: "top", label: "Top", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Factors to compare when choosing a course" },
  { slug: "number-one", label: "No. 1", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "How to find a suitable course for your goals" },
  { slug: "top-rated", label: "Top-rated", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Compare published course details" },
  { slug: "highly-rated", label: "Highly rated", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Review verifiable course information" },
  { slug: "recommended", label: "Recommended", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Ways to compare available programs" },
  { slug: "popular", label: "Popular", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Explore currently published programs" },
  { slug: "leading", label: "Leading", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Understand common course formats" },
  { slug: "affordable", label: "Affordable", intent: "commercial", requiresEvidence: true, createLandingPage: true, safeFraming: "Compare current published prices" },
  { slug: "budget-friendly", label: "Budget-friendly", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Compare current prices and course inclusions" },
  { slug: "premium", label: "Premium", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Review course format and included support" },
  { slug: "professional", label: "Professional", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Review instructor and program details" },
  { slug: "trusted", label: "Trusted", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Check transparent policies and course details" },
  { slug: "expert-led", label: "Expert-led", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Review instructor qualifications when listed" },
  { slug: "highly-recommended", label: "Highly recommended", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Choose based on your learning needs" },
  { slug: "enroll-online", label: "Enroll online", intent: "transactional", requiresEvidence: false, createLandingPage: true, safeFraming: "Enroll online in a published course" },
  { slug: "join-online", label: "Join online", intent: "transactional", requiresEvidence: false, createLandingPage: false, safeFraming: "Learn online from your location" },
  { slug: "book-a-session", label: "Book a session", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Check current session availability" },
  { slug: "start-learning", label: "Start learning", intent: "transactional", requiresEvidence: false, createLandingPage: false, safeFraming: "Review available courses" },
  { slug: "buy-a-course", label: "Buy a course", intent: "transactional", requiresEvidence: false, createLandingPage: false, safeFraming: "Review price and course terms before enrollment" },
  { slug: "online-classes", label: "Online classes", intent: "transactional", requiresEvidence: false, createLandingPage: false, safeFraming: "Explore courses delivered online" },
  { slug: "live-classes", label: "Live classes", intent: "transactional", requiresEvidence: true, createLandingPage: true, safeFraming: "Only describe live delivery when course records confirm it" },
  { slug: "private-sessions", label: "Private sessions", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Confirm private session availability before booking" },
  { slug: "group-sessions", label: "Group sessions", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Only mention group sessions when confirmed" },
  { slug: "one-on-one-coaching", label: "One-on-one coaching", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Use listed coach and booking availability" },
  { slug: "guided-sessions", label: "Guided sessions", intent: "transactional", requiresEvidence: true, createLandingPage: true, safeFraming: "Describe only guidance supported by course details" },
  { slug: "free-courses", label: "Free courses", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Include only courses whose current price is zero" },
  { slug: "paid-courses", label: "Paid courses", intent: "transactional", requiresEvidence: true, createLandingPage: false, safeFraming: "Show actual current prices" },
  { slug: "beginner-friendly", label: "Beginner-friendly", intent: "commercial", requiresEvidence: false, createLandingPage: true, safeFraming: "Use published level and prerequisites" },
  { slug: "intermediate", label: "Intermediate", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Only show courses marked intermediate" },
  { slug: "advanced", label: "Advanced", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Only show courses marked advanced" },
  { slug: "step-by-step", label: "Step-by-step", intent: "informational", requiresEvidence: false, createLandingPage: false, safeFraming: "Use accurate instructional content" },
  { slug: "structured", label: "Structured", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Describe the curriculum shown on the course" },
  { slug: "self-paced", label: "Self-paced", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Only describe courses whose format confirms this" },
  { slug: "instructor-led", label: "Instructor-led", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Only describe instructor delivery when confirmed" },
  { slug: "flexible", label: "Flexible", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Avoid promising schedule flexibility unless stated" },
  { slug: "daily", label: "Daily", intent: "informational", requiresEvidence: false, createLandingPage: false, safeFraming: "Educational daily practice suggestions" },
  { slug: "weekly", label: "Weekly", intent: "informational", requiresEvidence: false, createLandingPage: false, safeFraming: "Use actual schedule information" },
  { slug: "short-term", label: "Short-term", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Use the published duration" },
  { slug: "intensive", label: "Intensive", intent: "commercial", requiresEvidence: true, createLandingPage: false, safeFraming: "Only use where a course description supports it" },
];
