import AnnouncementBar from "@/components/AnnouncementBar/AnnouncementBar";
import Header from "@/components/Header/Header";
import Footer from "@/components/Footer/Footer";
import LeadMagnetPopup from "@/components/LeadMagnetPopup/LeadMagnetPopup";
import FloatingActions from "@/components/FloatingActions/FloatingActions";
import FloatingAssessmentButton from "@/components/assessment/FloatingAssessmentButton";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import PageBreadcrumb from "@/components/PageBreadcrumb/PageBreadcrumb";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export default async function WebsiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, categories] = await Promise.all([
    getSession(),
    prisma.courseCategory.findMany({
      where: { isPublished: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      take: 6,
      select: { name: true, slug: true },
    }).catch(() => []),
  ]);

  return (
    <>
      <AnnouncementBar />
      <Header
        isAuthenticated={Boolean(session)}
        userRole={session?.role ?? null}
      />
      <PageBreadcrumb />
      <main>{children}</main>
      <Footer categories={categories} />
      <LeadMagnetPopup />
      <FloatingActions />
      <FloatingAssessmentButton />
      <AnalyticsTracker />
    </>
  );
}
