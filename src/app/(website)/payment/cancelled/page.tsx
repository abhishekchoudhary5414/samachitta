import type { Metadata } from "next";
export const metadata: Metadata = { title: "Payment Cancelled", robots: { index: false, follow: false, noarchive: true } };
import Link from "next/link";
import { XCircle } from "lucide-react";

export default function PaymentCancelledPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: "600px", textAlign: "center" }}>
        <XCircle size={54} style={{ color: "var(--text-muted)", margin: "0 auto 1rem" }} />
        <h1 className="sectionTitle">Checkout Cancelled</h1>
        <p className="sectionSubtitle" style={{ marginBottom: "2rem" }}>
          Your checkout was cancelled and no charges were made. You can return
          to our courses anytime.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/courses" className="btnPrimary">
            Browse Courses
          </Link>
          <Link href="/contact" className="btnSecondary">
            Contact Support
          </Link>
        </div>
      </div>
    </section>
  );
}
