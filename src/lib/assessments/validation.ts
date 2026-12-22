import { z } from "zod";

export const submitAssessmentSchema = z.object({
  assessmentSlug: z.string().min(1),
  participantName: z.string().min(2, "Name is required").max(120).optional().or(z.literal("")),
  participantEmail: z.string().email("Valid email is required").max(160).optional().or(z.literal("")),
  participantPhone: z.string().max(30).optional().or(z.literal("")),
  marketingConsent: z.boolean().optional().default(false),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        selectedAnswer: z.string().min(1),
      })
    )
    .min(1),
});

export const claimAttemptSchema = z.object({
  attemptId: z.string().min(1),
});

export const createAssessmentSchema = z.object({
  title: z.string().min(3).max(160),
  slug: z
    .string()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only"),
  description: z.string().min(10).max(1000),
  isActive: z.boolean().optional().default(true),
});

export const updateAssessmentSchema = z.object({
  title: z.string().min(3).max(160).optional(),
  description: z.string().min(10).max(1000).optional(),
  isActive: z.boolean().optional(),
  answerOptions: z
    .array(
      z.object({
        label: z.string().min(1).max(60),
        score: z.number().int().min(0).max(100),
      })
    )
    .min(2)
    .optional(),
  resultCategories: z
    .array(
      z.object({
        key: z.string().min(1),
        minScore: z.number().int().min(0),
        maxScore: z.number().int().min(0),
        label: z.string().min(1),
        title: z.string().min(1),
        description: z.string().min(1),
      })
    )
    .min(1)
    .optional(),
  recommendations: z
    .array(
      z.object({
        category: z.string().min(1),
        title: z.string().min(1),
        description: z.string().min(1),
        actionLabel: z.string().min(1),
        actionHref: z.string().min(1),
      })
    )
    .optional(),
});

export const questionUpsertSchema = z.object({
  questionText: z.string().min(5).max(500),
  category: z.string().min(2).max(100),
  questionOrder: z.number().int().min(1).max(100),
  isActive: z.boolean().optional().default(true),
});

export const reorderQuestionsSchema = z.object({
  orderedIds: z.array(z.string().min(1)).min(1),
});
