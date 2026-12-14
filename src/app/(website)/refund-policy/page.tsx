import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Refund Policy",
};

export default function RefundPolicyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "820px" }}>
        <h1 className="sectionTitle">Refund Policy</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          Effective Date: January 1, 2026
        </p>
        <p style={{ marginBottom: "1rem" }}>
          We offer a 14-day refund window on self-paced online courses if you
          are not satisfied with your experience, provided less than 30% of the
          course lessons have been completed.
        </p>
        <p>
          1-on-1 coaching sessions may be rescheduled up to 24 hours in advance.
          To request a refund or reschedule, email hello@serenapath.com.
        </p>
      </div>
    </section>
  );
}
