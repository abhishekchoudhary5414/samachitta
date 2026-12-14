export interface AnswerOptionDef {
  label: string;
  score: number;
}

export interface QuestionDef {
  questionOrder: number;
  category: string;
  questionText: string;
}

export const MENTAL_WELLNESS_SLUG = "mental-wellness";

export const DEFAULT_ANSWER_OPTIONS: AnswerOptionDef[] = [
  { label: "Very Bad", score: 1 },
  { label: "Bad", score: 2 },
  { label: "Good", score: 3 },
  { label: "Very Good", score: 4 },
];

export const MENTAL_WELLNESS_QUESTIONS: QuestionDef[] = [
  {
    questionOrder: 1,
    category: "Emotional Well-being",
    questionText:
      "How would you rate your overall emotional state during the past two weeks?",
  },
  {
    questionOrder: 2,
    category: "Stress Management",
    questionText:
      "How well are you able to manage daily stress, pressure, and challenging situations?",
  },
  {
    questionOrder: 3,
    category: "Sleep Quality",
    questionText:
      "How would you rate your sleep quality and ability to wake up feeling refreshed?",
  },
  {
    questionOrder: 4,
    category: "Energy & Motivation",
    questionText:
      "How often do you feel energetic and motivated to complete your daily activities?",
  },
  {
    questionOrder: 5,
    category: "Concentration & Focus",
    questionText:
      "How well can you concentrate on your tasks without feeling mentally overwhelmed?",
  },
  {
    questionOrder: 6,
    category: "Social & Relationship Well-being",
    questionText:
      "How satisfied are you with your relationships and interactions with friends, family, and people around you?",
  },
  {
    questionOrder: 7,
    category: "Happiness & Enjoyment",
    questionText:
      "How often do you experience happiness, enjoyment, or satisfaction in your everyday life?",
  },
  {
    questionOrder: 8,
    category: "Self-Confidence",
    questionText:
      "How would you rate your confidence, self-worth, and acceptance of yourself?",
  },
  {
    questionOrder: 9,
    category: "Emotional Regulation",
    questionText:
      "How well can you understand and manage emotions such as sadness, anger, frustration, and anxiety?",
  },
  {
    questionOrder: 10,
    category: "Positive Outlook",
    questionText:
      "How positive and hopeful do you feel about your future and personal life?",
  },
];
