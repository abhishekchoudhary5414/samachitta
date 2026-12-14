import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms & Conditions",
};

export default function TermsPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "820px" }}>
        <h1 className="sectionTitle">Terms &amp; Conditions</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          Effective Date: January 1, 2026
        </p>
        <p style={{ marginBottom: "1rem" }}>
          All meditation programs, manifestation courses, and coaching sessions
          offered on Samachitta are educational and personal wellness
          offerings. They are not medical or mental health treatment and do not
          guarantee specific life, health, or financial outcomes.
        </p>
        <p>
          Course access is granted for individual, non-commercial use. Sharing
          login credentials or redistributing course materials is prohibited.
        </p>
      </div>
    </section>
  );
}
