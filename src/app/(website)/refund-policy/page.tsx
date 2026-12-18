import type { Metadata } from "next";
import RefundPageLayout, {
  type RefundHighlight,
  type RefundSection,
} from "./RefundPageLayout";

export const metadata: Metadata = {
  title: "Refund Policy | Samachitta",
  description:
    "Samachitta's refund and rescheduling policy for meditation courses and 1-on-1 Life Coach sessions.",
};

const HIGHLIGHTS: RefundHighlight[] = [
  { icon: "window", value: "7 days", label: "Course refund window" },
  { icon: "progress", value: "25%", label: "Maximum course progress" },
  { icon: "notice", value: "24 hrs", label: "Notice to reschedule or cancel" },
  { icon: "full", value: "100%", label: "Refund if we cannot hold your session" },
];

const SECTIONS: RefundSection[] = [
  {
    id: "courses",
    tab: "Courses",
    title: "Online Courses",
    icon: "course",
    tone: "ok",
    paragraphs: [
      "If you are not satisfied with a paid course, you may request a full refund within 7 days of purchase, provided you have not completed more than 25% of the course.",
    ],
  },
  {
    id: "sessions",
    tab: "1-on-1 Sessions",
    title: "1-on-1 Life Coach Sessions",
    icon: "session",
    tone: "ok",
    paragraphs: [
      "You may reschedule a booked session to another available empty slot at least 24 hours before the scheduled start time at no extra cost.",
      "Cancellations made at least 24 hours in advance are eligible for a full refund or session credit.",
    ],
  },
  {
    id: "guarantee",
    tab: "Our Guarantee",
    title: "If We Cannot Hold Your Session",
    icon: "guarantee",
    tone: "info",
    paragraphs: [
      "If we are unable to provide your booked 1-on-1 session for any reason, you will receive a 100% refund of the session fee.",
    ],
  },
  {
    id: "non-refundable",
    tab: "Non-Refundable",
    title: "Non-Refundable Cases",
    icon: "nonRefund",
    tone: "warn",
    paragraphs: [
      "Course purchases are non-refundable once 7 days have passed since purchase, or once more than 25% of the course has been completed.",
      "Sessions cancelled or rescheduled with less than 24 hours' notice, or missed without notice, are non-refundable.",
    ],
  },
  {
    id: "request",
    tab: "How to Request",
    title: "How to Request a Refund",
    icon: "request",
    tone: "info",
    paragraphs: [
      "To request a refund or rescheduling assistance, please email us with your order or booking ID.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <RefundPageLayout
      eyebrow="Billing & Policies"
      title="Refund Policy"
      subtitle="Fair, transparent guidelines for course refunds and 1-on-1 session rescheduling."
      lastUpdated="December 2026"
      contactEmail="hello@serenapath.com"
      highlights={HIGHLIGHTS}
      sections={SECTIONS}
    />
  );
}