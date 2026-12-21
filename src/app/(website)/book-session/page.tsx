import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, CircleHelp } from "lucide-react";
import JsonLd from "@/components/seo/JsonLd";
import { prisma } from "@/lib/prisma";
import { SITE_NAME, SITE_URL } from "@/lib/seo/config";
import { generateCanonical } from "@/lib/seo/generateCanonical";
import styles from "./bookSession.module.css";

export const dynamic = "force-dynamic";

const canonical = generateCanonical("/book-session");
const title = `Ask About an Online Session | ${SITE_NAME}`;
const description = "Explore current SamaChitta online session options and contact the team to confirm availability, scheduling and pricing.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical },
  robots: { index: true, follow: true },
  openGraph: { type: "website", title, description, url: canonical, siteName: SITE_NAME, images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: title }] },
  twitter: { card: "summary_large_image", title, description, images: ["/images/og-image.png"] },
};

export default async function BookSessionPage() {
  const sessionTypes = await prisma.sessionType.findMany({
    where: { isActive: true },
    select: { id: true, name: true, slug: true, description: true, durationMinutes: true, priceUsd: true, updatedAt: true },
    orderBy: { name: "asc" },
  }).catch(() => []);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: title,
    description,
    url: canonical,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };

  return (
    <>
      <JsonLd data={structuredData} />
      <section className={styles.hero}>
        <div className={`container ${styles.inner}`}>
          <p className={styles.eyebrow}><CalendarClock size={17} aria-hidden="true" /> Online sessions</p>
          <h1>Explore SamaChitta Online Sessions</h1>
          <p>Session descriptions and prices below come from currently active session records. Contact SamaChitta to confirm scheduling and availability before making plans. Sessions are online; this page does not represent a city office or in-person center.</p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <header className="sectionHeader">
            <p className="sectionEyebrow">Current catalog</p>
            <h2 className="sectionTitle">Available session types</h2>
            <p className="sectionSubtitle">Current schedule availability is confirmed by the SamaChitta team.</p>
          </header>
          {sessionTypes.length ? (
            <div className={styles.grid}>
              {sessionTypes.map((session) => (
                <article className={styles.card} key={session.id}>
                  <h3>{session.name}</h3>
                  <p>{session.description}</p>
                  <dl><dt>Duration</dt><dd>{session.durationMinutes} minutes</dd><dt>Listed price</dt><dd>{new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(session.priceUsd / 100)}</dd></dl>
                  <Link className="btnSecondary" href="/contact">Ask about availability</Link>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.empty}>No session types are currently listed. Contact SamaChitta to ask about current online options.</p>
          )}
          <aside className={styles.note}><CircleHelp size={20} aria-hidden="true" /><p>Availability, schedule, and supported payment options can vary. The contact team can confirm current details.</p></aside>
        </div>
      </section>
    </>
  );
}
