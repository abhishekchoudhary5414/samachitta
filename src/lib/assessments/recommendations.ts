export interface RecommendationRule {
  category: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
}

export const DEFAULT_RECOMMENDATION_RULES: RecommendationRule[] = [
  {
    category: "Stress Management",
    title: "Guided Relaxation & Breathing Exercises",
    description:
      "Short daily breathwork and guided relaxation sessions can help calm your nervous system during demanding days.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Sleep Quality",
    title: "Sleep Meditation & Bedtime Relaxation",
    description:
      "Winding down with a gentle evening meditation or body scan can support more restful, restorative sleep.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Concentration & Focus",
    title: "Mindfulness & Focus Exercises",
    description:
      "Single-pointed attention and mindful breathing practices help reduce mental clutter and improve clarity.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Self-Confidence",
    title: "Self-Love & Confidence-Building Activities",
    description:
      "Compassionate self-reflection and positive affirmation practices can nurture stronger self-acceptance.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Emotional Regulation",
    title: "Emotional Awareness & Journaling Exercises",
    description:
      "Observing emotions without judgment and writing them down can make difficult feelings easier to navigate.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Emotional Well-being",
    title: "Daily Grounding & Emotional Check-ins",
    description:
      "Taking five quiet minutes each morning to check in with yourself supports steadier emotional balance.",
    actionLabel: "Book a Session",
    actionHref: "/book-session",
  },
  {
    category: "Energy & Motivation",
    title: "Morning Intention & Gentle Movement",
    description:
      "Pairing a brief morning intention with light stretching or walking can naturally lift daily energy.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Social & Relationship Well-being",
    title: "Mindful Connection & Listening",
    description:
      "Reaching out to a trusted friend or practicing present, unhurried conversation strengthens supportive bonds.",
    actionLabel: "Book a Session",
    actionHref: "/book-session",
  },
  {
    category: "Happiness & Enjoyment",
    title: "Gratitude & Joyful Moments Practice",
    description:
      "Noticing one small thing you appreciate each day helps train attention toward everyday moments of joy.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
  {
    category: "Positive Outlook",
    title: "Visioning & Hopeful Reflection",
    description:
      "Gentle visualization and setting small, achievable intentions can foster a calmer, more hopeful outlook.",
    actionLabel: "Explore Courses",
    actionHref: "/courses",
  },
];

export interface AnswerForRecommendation {
  category: string;
  score: number;
}

export function getPersonalizedRecommendations(
  answers: AnswerForRecommendation[],
  rules: RecommendationRule[] = DEFAULT_RECOMMENDATION_RULES
): RecommendationRule[] {
  // Prioritize areas with score <= 2 (Very Bad or Bad)
  const lowScoringCategories = answers
    .filter((a) => a.score <= 2)
    .sort((a, b) => a.score - b.score)
    .map((a) => a.category);

  const matched: RecommendationRule[] = [];
  for (const cat of lowScoringCategories) {
    const rule = rules.find((r) => r.category === cat);
    if (rule && !matched.some((m) => m.category === rule.category)) {
      matched.push(rule);
    }
  }

  // If user scored >= 3 on everything, offer 3 supportive maintenance recommendations
  if (matched.length === 0) {
    return rules.slice(0, 3);
  }

  return matched.slice(0, 4);
}
