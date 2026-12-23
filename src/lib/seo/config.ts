import { getPublicAnalyticsConfig } from "@/lib/analytics/analyticsConfig";

export const SITE_NAME = "SamaChitta";
export const SITE_URL = getPublicAnalyticsConfig().siteUrl;
export const SITE_DESCRIPTION =
  "SamaChitta is an online wellness education platform offering meditation, mindfulness, manifestation, breathwork, and guided sessions.";
export const SITE_LOGO = `${SITE_URL}/logo/logo.png`;

export const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/courses",
  "/meditations",
  "/coaches",
  "/free-resources",
  "/assessment/mental-wellness",
  "/blog",
  "/book-session",
  "/contact",
  "/faq",
  "/instagram",
  "/youtube",
  "/privacy-policy",
  "/terms",
  "/refund-policy",
  "/disclaimer",
] as const;

export const PAGE_SEO: Record<string, { title: string; description: string }> = {
"/": {
  title: "Meditation, Mindfulness & Manifestation | SamaChitta",
  description: "Discover inner peace through meditation, mindfulness, manifestation, self-awareness and better sleep. Reduce stress, restore balance and enhance your well-being."
},
  "/about": { title: "About SamaChitta | Online Wellness Education", description: "Learn about SamaChitta’s practical, beginner-friendly approach to meditation, mindfulness, manifestation and online wellness education." },
  "/courses": { title: "Online Meditation & Wellness Courses", description: "Compare online meditation, mindfulness, manifestation and breathwork courses, with clear course details and pricing." },
  "/meditations": { title: "Guided Meditation Practices Online", description: "Explore guided meditation practices designed to support a consistent, mindful routine at home or on the go." },
  "/coaches": { title: "Meet Our Life Coaches | SamaChitta", description: "Meet SamaChitta life coaches offering thoughtful guidance in meditation, mindfulness, breathwork, and personal growth." },
  "/free-resources": { title: "Free Meditation & Mindfulness Resources", description: "Explore free meditation guides, mindfulness exercises, manifestation workbooks and guided videos from SamaChitta." },
  "/assessment/mental-wellness": { title: "Mental Wellness Self-Reflection", description: "Use SamaChitta’s self-reflection assessment to explore your current wellness priorities. It is educational and not a clinical diagnosis." },
  "/blog": { title: "Meditation & Mindfulness Articles", description: "Read practical articles on meditation, mindfulness, breathwork, manifestation and building a steady wellness routine." },
  "/book-session": { title: "Ask About an Online Session | SamaChitta", description: "Explore current SamaChitta online session options and contact the team to confirm availability, scheduling and pricing." },
  "/instagram": { title: "SamaChitta on Instagram", description: "Explore mindfulness content and updates from SamaChitta on Instagram." },
  "/youtube": { title: "SamaChitta Guided Meditation Videos", description: "Watch SamaChitta's online guided meditation and mindfulness videos." },
  "/contact": { title: "Contact SamaChitta", description: "Contact SamaChitta with questions about online courses, guided sessions, bookings or support." },
  "/faq": { title: "Frequently Asked Questions | SamaChitta", description: "Find answers about SamaChitta courses, online sessions, scheduling, pricing and getting started with meditation." },
  "/privacy-policy": { title: "Privacy Policy | SamaChitta", description: "Review how SamaChitta handles information when you use our website and online wellness services." },
  "/terms": { title: "Terms and Conditions | SamaChitta", description: "Read the terms that apply to SamaChitta’s website, online courses and services." },
  "/refund-policy": { title: "Refund Policy | SamaChitta", description: "Review SamaChitta’s refund terms for applicable purchases and services." },
  "/disclaimer": { title: "Wellness Disclaimer | SamaChitta", description: "Understand the educational scope of SamaChitta content and why it does not replace professional healthcare." },
};