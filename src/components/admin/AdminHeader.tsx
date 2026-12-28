"use client";

import { useEffect, useState } from "react";
import { Bell, Mail } from "lucide-react";
import type { AdminTab } from "./AdminSidebar";
import styles from "./AdminHeader.module.css";

const TAB_TITLES: Record<AdminTab, string> = {
  overview: "Dashboard",
  courses: "All courses",
  orders: "Orders & payments",
  customers: "Customers",
  leads: "Lead Magnet Data",
  contacts: "Contact Data",
  messaging: "Direct Messages",
  clicks: "WhatsApp & Email Logs",
  notifications: "Notifications",
  email: "Email & SMTP",
  assessments: "Assessments & Scores",
  meetings: "Session & Meeting Management",
  enrollments: "Enrolled Courses",
  coaches: "Life Coach Management",
  blogs: "Blog Management",
  drive: "Google Drive Storage",
  analytics: "Website & Course Analytics",
  create_course: "Add Course",
  categories: "Course Categories",
  coupons: "Coupons & Discounts",
  social_media: "Social Media Management",
  ably_usage: "Ably Usage",
  direct_chat: "Direct Chat",
  seo: "SEO, AEO & GEO",
  free_resources: "Free Resources",
  search_console: "Google Search Console",
  google_analytics: "Google Analytics",
  google_analytics_admin: "Google Analytics Admin",
  google_tag_manager: "Google Tag Manager",
  google_oauth_verification: "Google OAuth Verification",
  api_status: "API Status",
};

const formatCount = (n: number) => n.toLocaleString("en-US");

/** Faint decorative rings that sit behind the right-hand controls. */
function HeaderArt() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 120 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="60" cy="60" r="58" strokeDasharray="2 5" />
      <circle cx="60" cy="60" r="44" />
      <circle cx="60" cy="60" r="30" />
      <circle cx="60" cy="60" r="16" />
    </svg>
  );
}

export default function AdminHeader({
  activeTab,
  subscribersCount,
  onOpenNotifications,
}: {
  activeTab: AdminTab;
  subscribersCount: number;
  messagesCount?: number;
  onOpenNotifications?: () => void;
}) {
  const [notifCount, setNotifCount] = useState<number>(0);

  useEffect(() => {
    const loadCount = () => {
      fetch("/api/admin/notifications")
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (typeof d?.unreadCount === "number") {
            setNotifCount(d.unreadCount);
          } else if (Array.isArray(d?.notifications)) {
            setNotifCount(d.notifications.length);
          }
        })
        .catch(() => {});
    };
    loadCount();
    window.addEventListener("admin-notifications-updated", loadCount);
    const pollId = window.setInterval(loadCount, 15000);
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel("admin-notifications") : null;
    channel?.addEventListener("message", loadCount);
    return () => {
      window.removeEventListener("admin-notifications-updated", loadCount);
      window.clearInterval(pollId);
      channel?.close();
    };
  }, []);

  const subscribersLabel = subscribersCount === 1 ? "subscriber" : "subscribers";
  const messagesLabel = `${formatCount(notifCount)} ${notifCount === 1 ? "notification" : "notifications"}`;

  return (
    <header className={styles.header}>
      <HeaderArt />

      {/* key re-runs the short entrance when the section changes */}
      <h1 key={activeTab} className={styles.title}>
        {TAB_TITLES[activeTab]}
      </h1>

      <div className={styles.right}>
        <span className={styles.badge}>
          <Mail size={14} aria-hidden="true" />
          <span>
            {formatCount(subscribersCount)}
            <span className={styles.badgeText}> {subscribersLabel}</span>
          </span>
        </span>

        <button
          type="button"
          className={styles.notifBtn}
          aria-label={messagesLabel}
          title={messagesLabel}
          onClick={onOpenNotifications}
        >
          <Bell size={18} aria-hidden="true" />
          {notifCount > 0 && (
            <span className={styles.notifCount} aria-hidden="true">
              {notifCount > 99 ? "99+" : notifCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}