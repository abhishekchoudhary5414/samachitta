"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminSidebar, { type AdminTab } from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCourses, {
  type AdminCourseRow,
} from "@/components/admin/sections/AdminCourses";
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
import SessionMeetingManagement from "@/components/admin/SessionMeetingManagement";
import AdminEnrollments from "@/components/admin/AdminEnrollments";
import LifeCoachManagement from "@/components/admin/LifeCoachManagement";
import BlogManagement from "@/components/admin/BlogManagement";
import AdminSocialMedia from "@/components/admin/AdminSocialMedia";
import AdminAblyUsage from "@/components/admin/AdminAblyUsage";
import AdminDirectChat from "@/components/admin/AdminDirectChat";
import DriveStorage from "@/components/admin/DriveStorage";
import AdminAnalytics from "@/components/admin/AdminAnalytics";
import AdminCourseCreator from "@/components/admin/AdminCourseCreator";
import AdminCategoryManager from "@/components/admin/AdminCategoryManager";
import CouponManagement from "@/components/admin/CouponManagement";
import SeoControlCenter from "@/components/admin/SeoControlCenter";
import AdminFreeResources from "@/components/admin/AdminFreeResources";
import AssessmentManagement from "@/components/admin/AssessmentManagement";
import AdminOverview from "@/components/admin/sections/AdminOverview";
import SearchConsoleDashboard from "@/components/admin/google/SearchConsoleDashboard";
import GoogleAnalyticsDashboard from "@/components/admin/google/GoogleAnalyticsDashboard";
import GoogleAnalyticsAdminDashboard from "@/components/admin/google/GoogleAnalyticsAdminDashboard";
import GoogleTagManagerDashboard from "@/components/admin/google/GoogleTagManagerDashboard";
import MessagingPanel from "@/components/common/MessagingPanel";
import styles from "./admin.module.css";

interface AdminProps {
  stats: {
    totalCustomers: number;
    totalCourses: number;
    totalRevenueCents: number;
    totalEnrollments: number;
  };
  courses: AdminCourseRow[];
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
  const [freeResourceSubtab, setFreeResourceSubtab] = useState("list");
  const [courseEditorPreviousTab, setCourseEditorPreviousTab] = useState<AdminTab>("courses");
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [courses, setCourses] = useState(initialCourses);
  const [leads, setLeads] = useState(initialLeads);
  const [contacts, setContacts] = useState(initialContacts);
  const router = useRouter();

  useEffect(() => {
    const savedSubtab = window.sessionStorage.getItem("free_resources_subtab");
    if (savedSubtab) setFreeResourceSubtab(savedSubtab);
    const handleSubtab = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      setFreeResourceSubtab(next);
      window.sessionStorage.setItem("free_resources_subtab", next);
    };
    window.addEventListener("free-resources-subtab", handleSubtab);
    return () => window.removeEventListener("free-resources-subtab", handleSubtab);
  }, []);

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
          {tab === "meetings" && <SessionMeetingManagement />}

          {tab === "enrollments" && <AdminEnrollments />}

          {tab === "coaches" && <LifeCoachManagement />}

          {tab === "blogs" && <BlogManagement />}

        {tab === "social_media" && <AdminSocialMedia />}

        {tab === "ably_usage" && <AdminAblyUsage />}

        {tab === "direct_chat" && <AdminDirectChat />}

          {tab === "drive" && <DriveStorage />}

          {tab === "analytics" && <AdminAnalytics />}

          {tab === "seo" && (
            <SeoControlCenter
              onViewCourses={() => setTab("courses")}
              onViewBlogs={() => setTab("blogs")}
            />
          )}

          {tab === "free_resources" && <AdminFreeResources initialSubtab={freeResourceSubtab} />}

          {tab === "create_course" && (
            <AdminCourseCreator
              courseId={editingCourseId}
              onCreated={() => {
                setEditingCourseId(null);
                router.refresh();
                setTab("courses");
              }}
              onBack={() => {
                setEditingCourseId(null);
                setTab(courseEditorPreviousTab);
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
                setCourseEditorPreviousTab(tab);
                setEditingCourseId(null);
                setTab("create_course");
              }}
              onEditCourse={(id) => {
                setCourseEditorPreviousTab(tab);
                setEditingCourseId(id);
                setTab("create_course");
              }}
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
              ordersCount={orders.length}
            />
          )}

          {tab === "email" && <AdminEmail emailLogs={emailLogs} />}

          {tab === "overview" && (
            <>
              <AdminOverview stats={stats} courses={courses} />
            </>
          )}

          {tab === "assessments" && <AssessmentManagement />}

          {tab === "search_console" && <SearchConsoleDashboard />}

          {tab === "google_analytics" && <GoogleAnalyticsDashboard />}

          {tab === "google_analytics_admin" && <GoogleAnalyticsAdminDashboard />}

          {tab === "google_tag_manager" && <GoogleTagManagerDashboard />}
        </main>
      </div>
    </div>
  );
}
