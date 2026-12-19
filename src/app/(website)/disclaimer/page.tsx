import type { Metadata } from "next";
import DisclaimerPageLayout, {
  type DisclaimerSection,
} from "./DisclaimerPageLayout";

export const metadata: Metadata = {
  title: "Disclaimer | SamaChitta",
  description:
    "Important wellness and non-clinical disclaimer for SamaChitta courses, Life Coaching, and self-assessments.",
};

const SECTIONS: DisclaimerSection[] = [
  {
    title: "Not Medical or Clinical Advice",
    icon: "medical",
    tone: "info",
    paragraphs: [
      "SamaChitta provides educational meditation courses, mindfulness practices, manifestation guidance, and non-clinical Life Coaching. Nothing on this platform constitutes medical, psychological, psychiatric, or therapeutic advice.",
    ],
  },
  {
    title: "Mental Wellness Self-Assessment",
    icon: "assessment",
    tone: "info",
    paragraphs: [
      "Our Mental Wellness Assessment is a self-reflection tool based on self-reported responses. Its score bands are not clinically validated diagnostic thresholds and should not be treated as a diagnosis or a substitute for professional mental health care.",
    ],
  },
  {
    title: "When to Seek Professional Help",
    icon: "help",
    tone: "alert",
    paragraphs: [
      "If you are experiencing severe emotional distress, a mental health crisis, or a medical emergency, please contact a qualified healthcare professional or local emergency services immediately.",
    ],
  },
];

export default function DisclaimerPage() {
  return (
    <DisclaimerPageLayout
      eyebrow="Important Notice"
      title="Wellness Disclaimer"
      subtitle="Understanding the scope of SamaChitta's meditation, mindfulness, and life coaching offerings."
      lastUpdated="December 2026"
      callout="SamaChitta offers educational and non-clinical wellness support. It is not a substitute for medical or mental health care."
      sections={SECTIONS}
    />
  );
}