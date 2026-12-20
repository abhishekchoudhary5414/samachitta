import { pageMetadata } from "@/lib/seo/metadata";
import LegalPageLayout from "@/components/LegalPage/LegalPageLayout";
import JsonLd from "@/components/seo/JsonLd";

export const metadata = pageMetadata("/faq");

export default function FaqPage() {
  const sections = [
    { title: "How do I join a live 1-on-1 or course session?", answer: "Once your session is scheduled, a unique Google Meet link is automatically generated and shown in your Student Dashboard under My Sessions & Meetings, as well as in your confirmation email." },
    { title: "How does Life Coach assignment work?", answer: "You can explore our Life Coaches on the homepage, request your preferred coach, or ask our team to recommend the best coach for your goals from your dashboard." },
    { title: "Can I change my session time slot?", answer: "Yes. Inside your enrolled course or dashboard, you can view your Life Coach's available empty slots and reschedule to another open time." },
    { title: "Is the Mental Wellness Assessment a medical diagnosis?", answer: "No. It is a 10-question self-reflection tool designed to help you understand your general emotional and mental well-being over the past two weeks." },
  ];
  return (
    <>
    <JsonLd data={{
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: sections.map(({ title, answer }) => ({ "@type": "Question", name: title, acceptedAnswer: { "@type": "Answer", text: answer } })),
    }} />
    <LegalPageLayout
      eyebrow="Help Center"
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about our courses, Life Coaches, and live sessions."
      lastUpdated="December 2026"
      sections={sections.map(({ title, answer }) => ({ title, paragraphs: [answer] }))}
    />
    </>
  );
}
