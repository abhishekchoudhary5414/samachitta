import type { Metadata } from "next";
import LegalPageLayout from "@/components/LegalPage/LegalPageLayout";

export const metadata: Metadata = {
  title: "Disclaimer | Samachitta",
  description:
    "Important wellness and non-clinical disclaimer for Samachitta courses, Life Coaching, and self-assessments.",
};

export default function DisclaimerPage() {
  return (
    <LegalPageLayout
      eyebrow="Important Notice"
      title="Wellness Disclaimer"
      subtitle="Understanding the scope of Samachitta's meditation, mindfulness, and life coaching offerings."
      lastUpdated="December 2026"
      sections={[
        {
          title: "Not Medical or Clinical Advice",
          paragraphs: [
            "Samachitta provides educational meditation courses, mindfulness practices, manifestation guidance, and non-clinical Life Coaching. Nothing on this platform constitutes medical, psychological, psychiatric, or therapeutic advice.",
          ],
        },
        {
          title: "Mental Wellness Self-Assessment",
          paragraphs: [
            "Our Mental Wellness Assessment is a self-reflection tool based on self-reported responses. Its score bands are not clinically validated diagnostic thresholds and should not be treated as a diagnosis or a substitute for professional mental health care.",
          ],
        },
        {
          title: "When to Seek Professional Help",
          paragraphs: [
            "If you are experiencing severe emotional distress, a mental health crisis, or a medical emergency, please contact a qualified healthcare professional or local emergency services immediately.",
          ],
        },
      ]}
    />
  );
}
