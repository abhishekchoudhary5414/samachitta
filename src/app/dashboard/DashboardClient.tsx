"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import CustomerSidebar, {
  type CustomerTab,
} from "@/components/customer/CustomerSidebar";
import CustomerHeader from "@/components/customer/CustomerHeader";
import CustomerOverview from "@/components/customer/sections/CustomerOverview";
import CustomerCourses, {
  type CustomerEnrollmentItem,
} from "@/components/customer/sections/CustomerCourses";
import CustomerBookings, {
  type CustomerBookingItem,
} from "@/components/customer/sections/CustomerBookings";
import CustomerOrders, {
  type CustomerOrderItem,
} from "@/components/customer/sections/CustomerOrders";
import CustomerNotifications from "@/components/customer/sections/CustomerNotifications";
import CustomerProfile from "@/components/customer/sections/CustomerProfile";
import MyAssessments from "@/components/dashboard/MyAssessments";
import MySessionsMeetings from "@/components/dashboard/MySessionsMeetings";
import MyLifeCoaches from "@/components/dashboard/MyLifeCoaches";
import StudentFreeResources from "@/components/dashboard/StudentFreeResources";
import StudentLikedBlogs from "@/components/dashboard/StudentLikedBlogs";
import StudentMyCollection from "@/components/dashboard/StudentMyCollection";
import FindAndRequestCoach from "@/components/dashboard/FindAndRequestCoach";
import AssessmentRunner, {
  type RunnerOption,
  type RunnerQuestion,
} from "@/components/assessment/AssessmentRunner";
import CoursePlayerClient from "@/app/dashboard/courses/[slug]/CoursePlayerClient";
import MessagingPanel from "@/components/common/MessagingPanel";
import styles from "./dashboard.module.css";

interface DashboardProps {
  user: {
    id: string;
    name: string;
    email: string;
    timezone: string;
    countryCode: string | null;
    currency: string;
    dob?: Date | string | null;
    gender?: string | null;
  };
  enrollments: CustomerEnrollmentItem[];
  bookings: CustomerBookingItem[];
  orders: CustomerOrderItem[];
  pendingAssessment?: {
    title: string;
    slug: string;
    questions: RunnerQuestion[];
    answerOptions: RunnerOption[];
  } | null;
  initialChatEmail?: string | null;
}

export default function DashboardClient({
  user,
  enrollments,
  bookings,
  orders,
  pendingAssessment,
  initialChatEmail,
}: DashboardProps) {
  const [tab, setTab] = useState<CustomerTab>(
    initialChatEmail ? "messages" : "overview"
  );
  const [activeCourseSlug, setActiveCourseSlug] = useState<string | null>(null);
  const [messagingEmail, setMessagingEmail] = useState<string | null>(
    initialChatEmail ?? null
  );
  const router = useRouter();

  useEffect(() => {
    try {
      const pendingEmail = window.sessionStorage.getItem("pendingCoachChat");
      if (pendingEmail) {
        window.sessionStorage.removeItem("pendingCoachChat");
        setMessagingEmail(pendingEmail);
        setTab("messages");
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const activeEnrollment = enrollments.find(
    (enrollment) => enrollment.courseSlug === activeCourseSlug
  );

  return (
    <div className={styles.layout}>
      <CustomerSidebar
        activeTab={tab}
        onSelectTab={setTab}
        onLogout={handleLogout}
      />

      <div className={styles.contentWrap}>
        <CustomerHeader activeTab={tab} userName={user.name} />

        <main className={styles.main}>
          {activeEnrollment ? (
            <CoursePlayerClient
              courseTitle={activeEnrollment.courseTitle}
              courseSlug={activeEnrollment.courseSlug}
              modules={activeEnrollment.modules}
              initialCompletedIds={activeEnrollment.completedLessonIds}
              onBack={() => setActiveCourseSlug(null)}
            />
          ) : tab === "messages" ? (
            <MessagingPanel role="CUSTOMER" initialEmail={messagingEmail} />
          ) : pendingAssessment ? (
            <AssessmentRunner
              title={pendingAssessment.title}
              slug={pendingAssessment.slug}
              questions={pendingAssessment.questions}
              answerOptions={pendingAssessment.answerOptions}
              loggedInUser={{ name: user.name, email: user.email }}
              onComplete={() => {
                setTab("assessments");
                router.refresh();
              }}
            />
          ) : (
            <>
              {tab === "overview" && (
                <CustomerOverview
                  enrollmentsCount={enrollments.length}
                  bookingsCount={bookings.length}
                  ordersCount={orders.length}
                />
              )}

              {(tab === "overview" || tab === "courses") && (
                <CustomerCourses
                  enrollments={enrollments}
                  onContinue={setActiveCourseSlug}
                />
              )}

              {tab === "overview" && (
                <>
                  <MyAssessments
                    loggedInUser={{ name: user.name, email: user.email }}
                  />
                  <MySessionsMeetings />
                  <MyLifeCoaches
                    onChat={(email) => {
                      setMessagingEmail(email);
                      setTab("messages");
                    }}
                  />
                </>
              )}

              {tab === "assessments" && (
                <MyAssessments
                  loggedInUser={{ name: user.name, email: user.email }}
                />
              )}

              {tab === "my_collection" && <StudentMyCollection />}

              {tab === "coaches" && (
                <>
                  <MyLifeCoaches
                    onChat={(email) => {
                      setMessagingEmail(email);
                      setTab("messages");
                    }}
                  />
                </>
              )}

              {tab === "bookings" && (
                <>
                  <CustomerBookings bookings={bookings} />
                  <MySessionsMeetings />
                </>
              )}

              {tab === "orders" && <CustomerOrders orders={orders} />}

              {tab === "notifications" && <CustomerNotifications />}

              {tab === "profile" && <CustomerProfile user={user} />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
