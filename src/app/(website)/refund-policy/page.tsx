import type { Metadata } from "next";
import LegalPageLayout from "@/components/LegalPage/LegalPageLayout";

export const metadata: Metadata = {
  title: "Refund Policy | Samachitta",
  description:
    "Samachitta's refund and rescheduling policy for meditation courses and 1-on-1 Life Coach sessions.",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      eyebrow="Billing & Policies"
      title="Refund Policy"
      subtitle="Fair, transparent guidelines for course refunds and 1-on-1 session rescheduling."
      lastUpdated="December 2026"
      sections={[
        {
          title: "1. Online Courses",
          paragraphs: [
            "If you are not satisfied with a paid course, you may request a full refund within 7 days of purchase, provided you have not completed more than 25% of the course.",
          ],
        },
        {
          title: "2. 1-on-1 Life Coach Sessions",
          paragraphs: [
            "You may reschedule a booked session to another available empty slot at least 24 hours before the scheduled start time at no extra cost.",
            "Cancellations made at least 24 hours in advance are eligible for a full refund or session credit.",
          ],
        },
        {
          title: "3. How to Request a Refund",
          paragraphs: [
            "To request a refund or rescheduling assistance, please email hello@serenapath.com with your order or booking ID.",
          ],
        },
      ]}
    />
  );
}
