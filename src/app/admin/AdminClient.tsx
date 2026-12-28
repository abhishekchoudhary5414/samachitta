"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import AdminSidebar, { type AdminTab } from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import type { AdminCourseRow } from "@/components/admin/sections/AdminCourses";
import type { AdminOrderRow } from "@/components/admin/sections/AdminOrders";
import type { AdminCustomerRow } from "@/components/admin/sections/AdminCustomers";
import type { AdminLeadRow } from "@/components/admin/sections/AdminLeads";
import type { AdminContactRow } from "@/components/admin/sections/AdminContacts";
import type { AdminClickLogRow } from "@/components/admin/sections/AdminClickLogs";
import type { EmailLogRow } from "@/components/admin/sections/AdminEmail";
import styles from "./admin.module.css";

function AdminPanelLoading() {
  return <p className={styles.panelLoading} role="status">Opening section…</p>;
}

const AdminCourses = dynamic(() => import("@/components/admin/sections/AdminCourses"), { loading: AdminPanelLoading });
const AdminOrders = dynamic(() => import("@/components/admin/sections/AdminOrders"), { loading: AdminPanelLoading });
const AdminCustomers = dynamic(() => import("@/components/admin/sections/AdminCustomers"), { loading: AdminPanelLoading });
const AdminLeads = dynamic(() => import("@/components/admin/sections/AdminLeads"), { loading: AdminPanelLoading });
const AdminContacts = dynamic(() => import("@/components/admin/sections/AdminContacts"), { loading: AdminPanelLoading });
const AdminClickLogs = dynamic(() => import("@/components/admin/sections/AdminClickLogs"), { loading: AdminPanelLoading });
const AdminNotifications = dynamic(() => import("@/components/admin/sections/AdminNotifications"), { loading: AdminPanelLoading });
const AdminEmail = dynamic(() => import("@/components/admin/sections/AdminEmail"), { loading: AdminPanelLoading });
const SessionMeetingManagement = dynamic(() => import("@/components/admin/SessionMeetingManagement"), { loading: AdminPanelLoading });
const AdminEnrollments = dynamic(() => import("@/components/admin/AdminEnrollments"), { loading: AdminPanelLoading });
const LifeCoachManagement = dynamic(() => import("@/components/admin/LifeCoachManagement"), { loading: AdminPanelLoading });
const BlogManagement = dynamic(() => import("@/components/admin/BlogManagement"), { loading: AdminPanelLoading });
const AdminSocialMedia = dynamic(() => import("@/components/admin/AdminSocialMedia"), { loading: AdminPanelLoading });
const AdminAblyUsage = dynamic(() => import("@/components/admin/AdminAblyUsage"), { loading: AdminPanelLoading });
const AdminDirectChat = dynamic(() => import("@/components/admin/AdminDirectChat"), { loading: AdminPanelLoading });
const DriveStorage = dynamic(() => import("@/components/admin/DriveStorage"), { loading: AdminPanelLoading });
const AdminAnalytics = dynamic(() => import("@/components/admin/AdminAnalytics"), { loading: AdminPanelLoading });
const AdminCourseCreator = dynamic(() => import("@/components/admin/AdminCourseCreator"), { loading: AdminPanelLoading });
const AdminCategoryManager = dynamic(() => import("@/components/admin/AdminCategoryManager"), { loading: AdminPanelLoading });
const CouponManagement = dynamic(() => import("@/components/admin/CouponManagement"), { loading: AdminPanelLoading });
const SeoControlCenter = dynamic(() => import("@/components/admin/SeoControlCenter"), { loading: AdminPanelLoading });
const AdminFreeResources = dynamic(() => import("@/components/admin/AdminFreeResources"), { loading: AdminPanelLoading });
const AssessmentManagement = dynamic(() => import("@/components/admin/AssessmentManagement"), { loading: AdminPanelLoading });
const AdminOverview = dynamic(() => import("@/components/admin/sections/AdminOverview"), { loading: AdminPanelLoading });
const SearchConsoleDashboard = dynamic(() => import("@/components/admin/google/SearchConsoleDashboard"), { loading: AdminPanelLoading });
const GoogleAnalyticsDashboard = dynamic(() => import("@/components/admin/google/GoogleAnalyticsDashboard"), { loading: AdminPanelLoading });
const GoogleAnalyticsAdminDashboard = dynamic(() => import("@/components/admin/google/GoogleAnalyticsAdminDashboard"), { loading: AdminPanelLoading });
const GoogleTagManagerDashboard = dynamic(() => import("@/components/admin/google/GoogleTagManagerDashboard"), { loading: AdminPanelLoading });
const GoogleOAuthVerification = dynamic(() => import("@/components/admin/google/GoogleOAuthVerification"), { loading: AdminPanelLoading });
const AdminApiStatus = dynamic(() => import("@/components/admin/sections/AdminApiStatus"), { loading: AdminPanelLoading });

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
    const frame = window.requestAnimationFrame(() => {
      if (savedSubtab) setFreeResourceSubtab(savedSubtab);
    });
    const handleSubtab = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      setFreeResourceSubtab(next);
      window.sessionStorage.setItem("free_resources_subtab", next);
    };
    window.addEventListener("free-resources-subtab", handleSubtab);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("free-resources-subtab", handleSubtab);
    };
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

          {tab === "google_oauth_verification" && <GoogleOAuthVerification />}

          {tab === "api_status" && <AdminApiStatus />}
        </main>
      </div>
    </div>
  );
}
