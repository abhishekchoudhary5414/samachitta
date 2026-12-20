import type { Metadata } from "next";
export const metadata: Metadata = { title: "Payment Not Completed", robots: { index: false, follow: false, noarchive: true } };
import Link from "next/link";
import { AlertCircle } from "lucide-react";

export default function PaymentFailedPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "600px", textAlign: "center" }}>
        <AlertCircle size={54} style={{ color: "var(--secondary)", margin: "0 auto 1rem" }} />
        <h1 className="sectionTitle">Payment Failed</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          We were unable to process your payment. No charges were made. Please
          try again or contact support.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/courses" className="btnPrimary">
            Return to Courses
          </Link>
          <Link href="/contact" className="btnSecondary">
            Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
}
