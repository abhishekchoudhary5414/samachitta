import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
};

export default function PrivacyPolicyPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "820px" }}>
        <h1 className="sectionTitle">Privacy Policy</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          Effective Date: January 1, 2026
        </p>
        <p style={{ marginBottom: "1rem" }}>
          Samachitta respects your privacy. We collect only the information
          necessary to provide our online courses, guided meditations, and
          coaching bookings (such as your name, email address, and timezone).
        </p>
        <p style={{ marginBottom: "1rem" }}>
          Payment processing is handled securely by Stripe. We never store raw
          credit or debit card numbers on our servers.
        </p>
        <p>
          For privacy questions or data deletion requests, contact us at
          hello@serenapath.com.
        </p>
      </div>
    </section>
  );
}
