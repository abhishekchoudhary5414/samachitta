"use client";

import { useState } from "react";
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
import FindAndRequestCoach from "@/components/dashboard/FindAndRequestCoach";
import styles from "./dashboard.module.css";

interface DashboardProps {
  user: {
    id: string;
    name: string;
    email: string;
    timezone: string;
    dob?: Date | string | null;
    gender?: string | null;
  };
  enrollments: CustomerEnrollmentItem[];
  bookings: CustomerBookingItem[];
  orders: CustomerOrderItem[];
}

export default function DashboardClient({
  user,
  enrollments,
  bookings,
  orders,
}: DashboardProps) {
  const [tab, setTab] = useState<CustomerTab>("overview");
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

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
          {tab === "overview" && (
            <CustomerOverview
              enrollmentsCount={enrollments.length}
              bookingsCount={bookings.length}
              ordersCount={orders.length}
            />
          )}

          {(tab === "overview" || tab === "courses") && (
            <CustomerCourses enrollments={enrollments} />
          )}

          {tab === "overview" && (
            <>
              <MyAssessments />
              <MySessionsMeetings />
              <MyLifeCoaches />
              <FindAndRequestCoach />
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
        </main>
      </div>
    </div>
  );
}
