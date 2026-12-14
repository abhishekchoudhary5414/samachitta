import "dotenv/config";
import { PrismaClient, CourseLevel, UserRole } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import bcrypt from "bcryptjs";
import {
  MENTAL_WELLNESS_SLUG,
  MENTAL_WELLNESS_QUESTIONS,
  DEFAULT_ANSWER_OPTIONS,
} from "../src/lib/assessments/questions";
import { DEFAULT_RESULT_CATEGORIES } from "../src/lib/assessments/scoring";
import { DEFAULT_RECOMMENDATION_RULES } from "../src/lib/assessments/recommendations";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding database...");

  // 1. Users
  const adminPassword = await bcrypt.hash("Wtf@3112", 12);
  const customerPassword = await bcrypt.hash("Customer@2026!", 12);

  await prisma.user.upsert({
    where: { email: "wtf.meditation1@gmail.com" },
    update: {
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
    },
    create: {
      name: "Admin",
      email: "wtf.meditation1@gmail.com",
      passwordHash: adminPassword,
      role: UserRole.ADMIN,
      timezone: "America/New_York",
      bio: "Meditation & Manifestation Practitioner and Teacher.",
    },
  });

  await prisma.user.upsert({
    where: { email: "sarah@example.com" },
    update: {},
    create: {
      name: "Sarah Jenkins",
      email: "sarah@example.com",
      passwordHash: customerPassword,
      role: UserRole.CUSTOMER,
      timezone: "America/Los_Angeles",
    },
  });

  // 2. Course Categories
  const catMeditation = await prisma.courseCategory.upsert({
    where: { slug: "meditation" },
    update: {},
    create: {
      name: "Meditation",
      slug: "meditation",
      description: "Foundational and advanced guided meditation practices.",
    },
  });

  const catManifestation = await prisma.courseCategory.upsert({
    where: { slug: "manifestation" },
    update: {},
    create: {
      name: "Manifestation",
      slug: "manifestation",
      description: "Intentional living, mindset alignment, and manifestation.",
    },
  });

  const catMindfulness = await prisma.courseCategory.upsert({
    where: { slug: "mindfulness" },
    update: {},
    create: {
      name: "Mindfulness & Growth",
      slug: "mindfulness",
      description: "Daily mindfulness, self-love, and personal transformation.",
    },
  });

  // 3. Courses
  const coursesData = [
    {
      title: "Manifestation Mastery",
      slug: "manifestation-mastery",
      subtitle: "Align your daily thoughts, emotions, and actions with your highest intentions.",
      description:
        "A comprehensive 6-week online program designed to help you clarify your vision, release limiting beliefs, and cultivate a grounded, intentional manifestation practice.",
      learningObjectives: [
        "Clarify your core values and personal intentions",
        "Identify and reframe subconscious limiting beliefs",
        "Establish a consistent daily visualization and journaling ritual",
        "Practice nervous-system regulation for aligned action",
      ],
      priceUsd: 19700,
      level: CourseLevel.INTERMEDIATE,
      durationLabel: "6 Weeks",
      imageUrl: "/images/course-manifestation.jpg",
      isFeatured: true,
      categoryId: catManifestation.id,
      faqs: [
        {
          question: "How much time do I need each week?",
          answer: "Plan for 20–30 minutes per day for lessons and guided practices.",
        },
        {
          question: "Is this course self-paced?",
          answer: "Yes, you have lifetime access to all modules and can move at your own pace.",
        },
      ],
    },
    {
      title: "Meditation for Beginners",
      slug: "meditation-for-beginners",
      subtitle: "Build a calm, sustainable meditation habit from day one.",
      description:
        "Designed for newcomers to meditation, this 4-week course removes the guesswork and teaches practical breathwork, body scans, and gentle awareness techniques.",
      learningObjectives: [
        "Understand how to sit comfortably and work with a wandering mind",
        "Learn 4 foundational breathwork techniques for calm",
        "Build a 10-minute daily meditation routine",
      ],
      priceUsd: 9700,
      level: CourseLevel.BEGINNER,
      durationLabel: "4 Weeks",
      imageUrl: "/images/course-beginners.jpg",
      isFeatured: true,
      categoryId: catMeditation.id,
      faqs: [
        {
          question: "What if I can't stop thinking during meditation?",
          answer: "That is completely normal! We teach you how to observe thoughts gently without judgment.",
        },
      ],
    },
    {
      title: "Mindfulness & Inner Peace",
      slug: "mindfulness-and-inner-peace",
      subtitle: "Bring grounded presence into work, relationships, and everyday life.",
      description:
        "Discover practical mindfulness tools to reduce daily overwhelm, respond rather than react, and cultivate lasting emotional steadiness.",
      learningObjectives: [
        "Apply mindfulness to everyday routines and conversations",
        "Recognize stress triggers early and reset your focus",
        "Cultivate deeper presence and emotional clarity",
      ],
      priceUsd: 12900,
      level: CourseLevel.BEGINNER,
      durationLabel: "5 Weeks",
      imageUrl: "/images/course-mindfulness.jpg",
      isFeatured: true,
      categoryId: catMindfulness.id,
      faqs: [],
    },
    {
      title: "The Power of Positive Thinking",
      slug: "power-of-positive-thinking",
      subtitle: "Rewire habitual thought patterns with grounded cognitive mindfulness.",
      description:
        "Learn how to notice self-critical inner dialogue and replace it with realistic, empowering perspectives rooted in self-awareness.",
      learningObjectives: [
        "Spot common cognitive distortions and negative loops",
        "Practice evidence-based reframing and gratitude",
        "Strengthen emotional resilience during challenging seasons",
      ],
      priceUsd: 11900,
      level: CourseLevel.BEGINNER,
      durationLabel: "4 Weeks",
      imageUrl: "/images/course-positivity.jpg",
      isFeatured: false,
      categoryId: catMindfulness.id,
      faqs: [],
    },
    {
      title: "Creating Your Dream Reality",
      slug: "creating-your-dream-reality",
      subtitle: "Bridge inner alignment with intentional life design.",
      description:
        "An advanced 8-week immersion combining deep meditation, clarity mapping, and aligned habit architecture.",
      learningObjectives: [
        "Design a clear 12-month personal alignment roadmap",
        "Integrate morning and evening intention rituals",
        "Overcome procrastination through mindful momentum",
      ],
      priceUsd: 24900,
      level: CourseLevel.ADVANCED,
      durationLabel: "8 Weeks",
      imageUrl: "/images/course-dream.jpg",
      isFeatured: false,
      categoryId: catManifestation.id,
      faqs: [],
    },
    {
      title: "Self-Love & Personal Growth",
      slug: "self-love-and-personal-growth",
      subtitle: "Deepen self-compassion, healthy boundaries, and inner confidence.",
      description:
        "A nurturing 5-week program focused on healing self-doubt, honoring your needs, and building an authentic relationship with yourself.",
      learningObjectives: [
        "Practice heart-centered and loving-kindness meditations",
        "Set compassionate, clear personal boundaries",
        "Release perfectionism and embrace self-acceptance",
      ],
      priceUsd: 13900,
      level: CourseLevel.INTERMEDIATE,
      durationLabel: "5 Weeks",
      imageUrl: "/images/course-selflove.jpg",
      isFeatured: false,
      categoryId: catMindfulness.id,
      faqs: [],
    },
  ];

  for (const c of coursesData) {
    const course = await prisma.course.upsert({
      where: { slug: c.slug },
      update: {},
      create: {
        title: c.title,
        slug: c.slug,
        subtitle: c.subtitle,
        description: c.description,
        learningObjectives: c.learningObjectives,
        priceUsd: c.priceUsd,
        level: c.level,
        durationLabel: c.durationLabel,
        imageUrl: c.imageUrl,
        isFeatured: c.isFeatured,
        isPublished: true,
        categoryId: c.categoryId,
        faqs: c.faqs,
      },
    });

    const existingModules = await prisma.courseModule.count({
      where: { courseId: course.id },
    });

    if (existingModules === 0) {
      await prisma.courseModule.create({
        data: {
          title: "Module 1: Foundations & Intention",
          sortOrder: 1,
          courseId: course.id,
          lessons: {
            create: [
              {
                title: "Welcome & Setting Your Intention",
                description: "An introduction to the program and how to get the most from your practice.",
                durationMinutes: 12,
                isFreePreview: true,
                sortOrder: 1,
                videoUrl: "https://www.youtube.com/embed/inpok4MKVLM",
              },
              {
                title: "Grounding Breath & Presence",
                description: "A guided foundational practice to center your nervous system.",
                durationMinutes: 18,
                isFreePreview: false,
                sortOrder: 2,
                videoUrl: "https://www.youtube.com/embed/ZToicYcHIOU",
              },
            ],
          },
        },
      });
    }
  }

  // 4. Meditations
  const meditationsData = [
    {
      title: "Morning Clarity & Intention",
      slug: "morning-clarity-intention",
      category: "Morning Intention",
      description: "Start your morning with grounded breathwork and clear, calm intention.",
      durationMinutes: 10,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
      imageUrl: "/images/meditation-morning.jpg",
      isFeatured: true,
    },
    {
      title: "Abundance & Aligned Mindset",
      slug: "abundance-aligned-mindset",
      category: "Manifestation",
      description: "Release scarcity thoughts and tune into a calm, open state of possibility.",
      durationMinutes: 15,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
      imageUrl: "/images/meditation-abundance.jpg",
      isFeatured: true,
    },
    {
      title: "Deep Evening Unwind",
      slug: "deep-evening-unwind",
      category: "Sleep & Calm",
      description: "A gentle body scan to release the day's tension and prepare for restful sleep.",
      durationMinutes: 20,
      audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
      imageUrl: "/images/meditation-sleep.jpg",
      isFeatured: true,
    },
  ];

  for (const m of meditationsData) {
    await prisma.meditation.upsert({
      where: { slug: m.slug },
      update: {},
      create: m,
    });
  }

  // 5. Session Types
  const sessionsData = [
    {
      name: "1-on-1 Guided Meditation Session",
      slug: "guided-meditation-session",
      description: "A personalized 45-minute live meditation session tailored to your current stress levels and goals.",
      durationMinutes: 45,
      priceUsd: 9500,
    },
    {
      name: "Manifestation & Alignment Coaching",
      slug: "manifestation-coaching",
      description: "A 60-minute deep-dive coaching session to clarify your vision, dissolve blocks, and map aligned next steps.",
      durationMinutes: 60,
      priceUsd: 15000,
    },
    {
      name: "Personal Transformation Intensive",
      slug: "personal-transformation-intensive",
      description: "A 90-minute comprehensive session combining mindfulness, breathwork, and intentional life design.",
      durationMinutes: 90,
      priceUsd: 21000,
    },
  ];

  for (const s of sessionsData) {
    await prisma.sessionType.upsert({
      where: { slug: s.slug },
      update: {},
      create: s,
    });
  }

  // 6. Testimonials (marked as placeholder until real reviews are supplied)
  const existingTestimonials = await prisma.testimonial.count();
  if (existingTestimonials === 0) {
    await prisma.testimonial.createMany({
      data: [
        {
          name: "Amanda R.",
          role: "Austin, TX",
          courseOrService: "Manifestation Mastery",
          content:
            "[Sample Review] This program helped me slow down, get clear on what actually matters to me, and build a morning routine I genuinely look forward to.",
          rating: 5,
          isPlaceholder: true,
          isPublished: true,
        },
        {
          name: "Michael T.",
          role: "Seattle, WA",
          courseOrService: "Meditation for Beginners",
          content:
            "[Sample Review] I always thought I couldn't meditate. The step-by-step guidance made it approachable, practical, and calming.",
          rating: 5,
          isPlaceholder: true,
          isPublished: true,
        },
        {
          name: "Claire H.",
          role: "Chicago, IL",
          courseOrService: "1-on-1 Manifestation Coaching",
          content:
            "[Sample Review] Working together gave me the clarity and grounded confidence I needed during a major career transition.",
          rating: 5,
          isPlaceholder: true,
          isPublished: true,
        },
      ],
    });
  }

  // 7. Mental Wellness Assessment
  const mentalWellnessAssessment = await prisma.assessment.upsert({
    where: { slug: MENTAL_WELLNESS_SLUG },
    update: {
      title: "Mental Wellness Assessment",
      description:
        "Take a moment to understand your emotional well-being, thoughts, and overall mental wellness.",
      totalQuestions: MENTAL_WELLNESS_QUESTIONS.length,
      minimumScore: 10,
      maximumScore: 40,
      isActive: true,
      answerOptions: DEFAULT_ANSWER_OPTIONS as unknown as object,
      resultCategories: DEFAULT_RESULT_CATEGORIES as unknown as object,
      recommendations: DEFAULT_RECOMMENDATION_RULES as unknown as object,
    },
    create: {
      title: "Mental Wellness Assessment",
      slug: MENTAL_WELLNESS_SLUG,
      description:
        "Take a moment to understand your emotional well-being, thoughts, and overall mental wellness.",
      totalQuestions: MENTAL_WELLNESS_QUESTIONS.length,
      minimumScore: 10,
      maximumScore: 40,
      isActive: true,
      answerOptions: DEFAULT_ANSWER_OPTIONS as unknown as object,
      resultCategories: DEFAULT_RESULT_CATEGORIES as unknown as object,
      recommendations: DEFAULT_RECOMMENDATION_RULES as unknown as object,
    },
  });

  for (const q of MENTAL_WELLNESS_QUESTIONS) {
    await prisma.assessmentQuestion.upsert({
      where: {
        assessmentId_questionOrder: {
          assessmentId: mentalWellnessAssessment.id,
          questionOrder: q.questionOrder,
        },
      },
      update: {
        questionText: q.questionText,
        category: q.category,
        isActive: true,
      },
      create: {
        assessmentId: mentalWellnessAssessment.id,
        questionOrder: q.questionOrder,
        category: q.category,
        questionText: q.questionText,
        isActive: true,
      },
    });
  }

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
