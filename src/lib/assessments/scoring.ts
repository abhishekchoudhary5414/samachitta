export interface ResultCategoryDef {
  key: string;
  minScore: number;
  maxScore: number;
  label: string;
  title: string;
  description: string;
}

export const DEFAULT_RESULT_CATEGORIES: ResultCategoryDef[] = [
  {
    key: "needs-attention",
    minScore: 10,
    maxScore: 19,
    label: "Needs Attention",
    title: "Your Well-being Needs Attention",
    description:
      "Your responses suggest that you may be experiencing difficulties across several areas of your general well-being. Consider taking time for self-care, identifying sources of stress, and reaching out to someone you trust or a qualified mental health professional.",
  },
  {
    key: "below-balanced",
    minScore: 20,
    maxScore: 25,
    label: "Below Balanced",
    title: "Your Well-being Could Improve",
    description:
      "Your responses suggest that some aspects of your emotional and mental well-being may need additional attention. Developing healthy routines, practicing mindfulness, and maintaining supportive relationships may help.",
  },
  {
    key: "generally-balanced",
    minScore: 26,
    maxScore: 32,
    label: "Generally Balanced",
    title: "You Are Building a Healthy Balance",
    description:
      "Your responses indicate reasonably positive experiences in several areas of your well-being. Continue nurturing your emotional health and strengthening your daily wellness habits.",
  },
  {
    key: "positive-well-being",
    minScore: 33,
    maxScore: 40,
    label: "Positive Well-being",
    title: "Positive Well-being",
    description:
      "Your responses indicate positive experiences across the areas covered in this assessment. Continue maintaining healthy habits, meaningful relationships, and regular mindfulness practices.",
  },
];

export function calculateTotalScore(scores: number[]): number {
  return scores.reduce((sum, score) => sum + score, 0);
}

export function getResultCategory(
  totalScore: number,
  categories: ResultCategoryDef[] = DEFAULT_RESULT_CATEGORIES
): ResultCategoryDef {
  const matched = categories.find(
    (cat) => totalScore >= cat.minScore && totalScore <= cat.maxScore
  );
  if (matched) return matched;

  if (totalScore < categories[0].minScore) {
    return categories[0];
  }
  return categories[categories.length - 1];
}
