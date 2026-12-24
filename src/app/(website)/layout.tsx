import AnnouncementBar from "@/components/AnnouncementBar/AnnouncementBar";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import LeadMagnetPopup from "@/components/LeadMagnetPopup/LeadMagnetPopup";
import FloatingActions from "@/components/FloatingActions/FloatingActions";
import FloatingAssessmentButton from "@/components/assessment/FloatingAssessmentButton";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { getSession } from "@/lib/auth";
import { getHomepageCategories } from "@/lib/homepage-data";
import { Suspense } from "react";

async function SessionHeader() {
  const session = await getSession();

  return (
    <Header
      isAuthenticated={Boolean(session)}
      userRole={session?.role ?? null}
      userName={session?.name ?? null}
    />
  );
}

async function CategoryFooter() {
  const categories = await getHomepageCategories()
    .then((items) => items.slice(0, 6).map(({ name, slug }) => ({ name, slug })))
    .catch(() => []);

  return <Footer categories={categories} />;
}

export default function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AnnouncementBar />
      <Suspense fallback={<Header isAuthenticated={false} userRole={null} />}>
        <SessionHeader />
      </Suspense>
      <PageBreadcrumb />
      <main>{children}</main>
      <Suspense fallback={<Footer categories={[]} />}>
        <CategoryFooter />
      </Suspense>
      <LeadMagnetPopup />
      <FloatingActions />
      <FloatingAssessmentButton />
      <AnalyticsTracker />
    </>
  );
}
