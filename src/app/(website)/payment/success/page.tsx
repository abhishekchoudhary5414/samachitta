import type { Metadata } from "next";
export const metadata: Metadata = { title: "Payment Confirmation", robots: { index: false, follow: false, noarchive: true } };
import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";

export default function PaymentSuccessPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "600px", textAlign: "center" }}>
        <CheckCircle2 size={54} style={{ color: "var(--primary)", margin: "0 auto 1rem" }} />
        <h1 className="sectionTitle">Enrollment Confirmed</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          Thank you for your purchase! Your course access is now active in your
          learning dashboard.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/dashboard" className="btnPrimary">
            Go to My Dashboard
            <ArrowRight size={17} />
          </Link>
          <Link href="/courses" className="btnSecondary">
            Browse More Courses
          </Link>
        </div>
      </div>
    </section>
  );
}
