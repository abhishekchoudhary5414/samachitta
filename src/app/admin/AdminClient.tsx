"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import AdminSidebar, { type AdminTab } from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminOverview from "@/components/admin/sections/AdminOverview";
import AdminCourses, {
  type AdminCourseRow,
} from "@/components/admin/sections/AdminCourses";
import AdminBookings, {
  type AdminBookingRow,
} from "@/components/admin/sections/AdminBookings";
import AdminOrders, {
  type AdminOrderRow,
} from "@/components/admin/sections/AdminOrders";
import AdminCustomers, {
  type AdminCustomerRow,
} from "@/components/admin/sections/AdminCustomers";
import AdminLeads, {
  type AdminLeadRow,
} from "@/components/admin/sections/AdminLeads";
import AdminContacts, {
  type AdminContactRow,
} from "@/components/admin/sections/AdminContacts";
import AdminClickLogs, {
  type AdminClickLogRow,
} from "@/components/admin/sections/AdminClickLogs";
import AdminNotifications from "@/components/admin/sections/AdminNotifications";
import AdminEmail, {
  type EmailLogRow,
} from "@/components/admin/sections/AdminEmail";
import AssessmentManagement from "@/components/admin/AssessmentManagement";
import SessionMeetingManagement from "@/components/admin/SessionMeetingManagement";
import AdminEnrollments from "@/components/admin/AdminEnrollments";
import LifeCoachManagement from "@/components/admin/LifeCoachManagement";
import BlogManagement from "@/components/admin/BlogManagement";
import DriveStorage from "@/components/admin/DriveStorage";
import AdminAnalytics from "@/components/admin/AdminAnalytics";
import AdminCourseCreator from "@/components/admin/AdminCourseCreator";
import AdminCategoryManager from "@/components/admin/AdminCategoryManager";
import CouponManagement from "@/components/admin/CouponManagement";
import SeoManagement from "@/components/admin/SeoManagement";
import AdminFreeResources from "@/components/admin/AdminFreeResources";
import styles from "./admin.module.css";

interface AdminProps {
  stats: {
    totalCustomers: number;
    totalCourses: number;
    totalRevenueCents: number;
    totalEnrollments: number;
  };
  courses: AdminCourseRow[];
  bookings: AdminBookingRow[];
  orders: AdminOrderRow[];
  customers: AdminCustomerRow[];
  subscribersCount: number;
  messagesCount: number;
  leads: AdminLeadRow[];
  contacts: AdminContactRow[];
  clickLogs: AdminClickLogRow[];
  emailLogs: EmailLogRow[];
}

export default function AdminClient({
  stats,
  courses: initialCourses,
  bookings: initialBookings,
  orders,
  customers,
  subscribersCount,
  messagesCount,
  leads: initialLeads,
  contacts: initialContacts,
  clickLogs,
  emailLogs,
}: AdminProps) {
  const [tab, setTab] = useState<AdminTab>("overview");
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courses, setCourses] = useState(initialCourses);
  const [bookings, setBookings] = useState(initialBookings);
  const [leads, setLeads] = useState(initialLeads);
  const [contacts, setContacts] = useState(initialContacts);
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  const toggleCoursePublish = async (courseId: string, current: boolean) => {
    const res = await fetch("/api/admin/courses", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, isPublished: !current }),
    });
    if (res.ok) {
      setCourses((prev) =>
        prev.map((c) =>
          c.id === courseId ? { ...c, isPublished: !current } : c
        )
      );
    }
  };

  const updateBookingStatus = async (bookingId: string, status: string) => {
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId, status }),
    });
    if (res.ok) {
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status } : b))
      );
    }
  };

  const updateLeadStatus = async (leadId: string, status: string) => {
    const res = await fetch("/api/admin/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId, status }),
    });
    if (res.ok) {
      setLeads((prev) =>
        prev.map((l) => (l.id === leadId ? { ...l, status } : l))
      );
    }
  };

  const updateContactStatus = async (contactId: string, status: string) => {
    const res = await fetch("/api/admin/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contactId, status }),
    });
    if (res.ok) {
      setContacts((prev) =>
        prev.map((c) => (c.id === contactId ? { ...c, status } : c))
      );
    }
  };

  return (
    <div className={styles.layout}>
      <AdminSidebar
        activeTab={tab}
        onSelectTab={setTab}
        onLogout={handleLogout}
      />

      <div className={styles.contentWrap}>
        <AdminHeader
          activeTab={tab}
          subscribersCount={subscribersCount}
          messagesCount={messagesCount}
          onOpenNotifications={() => setTab("notifications")}
        />
        <main className={styles.main}>

        {tab === "overview" && (
          <>
            <AdminOverview stats={stats} courses={courses} />
            <AssessmentManagement />
          </>
        )}

        {tab === "assessments" && <AssessmentManagement />}

        {tab === "meetings" && <SessionMeetingManagement />}

        {tab === "enrollments" && <AdminEnrollments />}

        {tab === "coaches" && <LifeCoachManagement />}

        {tab === "blogs" && <BlogManagement />}

        {tab === "drive" && <DriveStorage />}

        {tab === "analytics" && <AdminAnalytics />}

        {tab === "seo" && <SeoManagement onViewCourses={() => setTab("courses")} onViewBlogs={() => setTab("blogs")} />}

        {tab === "free_resources" && <AdminFreeResources />}

        {tab === "create_course" && (
          <AdminCourseCreator
            courseId={editingCourseId}
            onCreated={() => {
              setEditingCourseId(null);
              router.refresh();
              setTab("courses");
            }}
          />
        )}

        {tab === "categories" && <AdminCategoryManager />}

        {tab === "coupons" && <CouponManagement />}

        {(tab === "overview" || tab === "courses") && (
          <AdminCourses
            courses={courses}
            onTogglePublish={toggleCoursePublish}
            onAddCourse={() => {
              setEditingCourseId(null);
              setTab("create_course");
            }}
            onEditCourse={(id) => {
              setEditingCourseId(id);
              setTab("create_course");
            }}
          />
        )}

        {tab === "bookings" && (
          <AdminBookings
            bookings={bookings}
            onUpdateStatus={updateBookingStatus}
          />
        )}

        {tab === "orders" && <AdminOrders orders={orders} />}

        {tab === "customers" && <AdminCustomers customers={customers} />}

        {tab === "leads" && (
          <AdminLeads leads={leads} onUpdateStatus={updateLeadStatus} />
        )}

        {tab === "contacts" && (
          <AdminContacts
            contacts={contacts}
            onUpdateStatus={updateContactStatus}
          />
        )}

        {tab === "clicks" && <AdminClickLogs clickLogs={clickLogs} />}

        {tab === "notifications" && (
          <AdminNotifications
            leadsCount={leads.length}
            contactsCount={contacts.length}
            bookingsCount={bookings.length}
            ordersCount={orders.length}
          />
        )}

        {tab === "email" && <AdminEmail emailLogs={emailLogs} />}
        </main>
      </div>
    </div>
  );
}
