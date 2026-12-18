"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  BookOpen,
  Calendar,
  CreditCard,
  Users,
  Bell,
  Mail,
  MessageSquare,
  MousePointerClick,
  UserPlus,
  LogOut,
  Sparkles,
  ClipboardCheck,
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from "lucide-react";
import styles from "./AdminSidebar.module.css";

export type AdminTab =
  | "overview"
  | "courses"
  | "bookings"
  | "orders"
  | "customers"
  | "leads"
  | "contacts"
  | "clicks"
  | "notifications"
  | "email"
  | "assessments"
  | "meetings"
  | "enrollments"
  | "coaches"
  | "blogs";

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    heading: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "assessments", label: "Assessments & Scores", icon: ClipboardCheck },
      { id: "meetings", label: "Session & Meeting Management", icon: Video },
      { id: "coaches", label: "Life Coach Management", icon: Users },
      { id: "blogs", label: "Blog Management", icon: BookOpen },
    ],
  },
  {
    heading: "Course management",
    items: [
      { id: "courses", label: "All courses", icon: BookOpen },
      { id: "enrollments", label: "Enrolled Courses", icon: Users },
    ],
  },
  {
    heading: "Customers & bookings",
    items: [
      { id: "bookings", label: "Bookings", icon: Calendar },
      { id: "orders", label: "Orders & payments", icon: CreditCard },
      { id: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    heading: "Communication",
    items: [
      { id: "leads", label: "Lead Magnet Data", icon: UserPlus },
      { id: "contacts", label: "Contact Data", icon: MessageSquare },
      { id: "clicks", label: "WhatsApp & Email Logs", icon: MousePointerClick },
      { id: "notifications", label: "Notifications", icon: Bell },
      { id: "email", label: "Email & SMTP", icon: Mail },
    ],
  },
];

/** Faint decorative line art that sits behind the bottom of the sidebar. */
function SidebarArt() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="100" cy="100" r="96" />
      <circle cx="100" cy="100" r="76" strokeDasharray="2 5" />
      <circle cx="100" cy="100" r="22" />
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse
          key={i}
          cx="100"
          cy="60"
          rx="10"
          ry="26"
          transform={`rotate(${i * 30} 100 100)`}
        />
      ))}
    </svg>
  );
}

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  onLogout,
}: {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onLogout: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const handleSelect = (tab: AdminTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <div className={styles.root}>
      <div className={styles.mobileBar}>
        <Link href="/" className={styles.brand}>
          <Sparkles size={18} aria-hidden="true" />
          <span>Samachitta Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className={styles.iconBtn}
          aria-label={mobileOpen ? "Close admin menu" : "Open admin menu"}
          aria-expanded={mobileOpen}
          aria-controls="admin-sidebar"
        >
          {mobileOpen ? (
            <X size={20} aria-hidden="true" />
          ) : (
            <Menu size={20} aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <button
          type="button"
          className={styles.backdrop}
          onClick={() => setMobileOpen(false)}
          aria-label="Close admin menu"
          tabIndex={-1}
        />
      )}

      <aside
        id="admin-sidebar"
        className={`${styles.sidebar} ${collapsed ? styles.collapsed : ""} ${
          mobileOpen ? styles.mobileOpen : ""
        }`}
      >
        <SidebarArt />

        <div className={styles.topRow}>
          <Link href="/" className={styles.brand}>
            <Sparkles size={18} aria-hidden="true" />
            <span className={styles.label}>Samachitta Admin</span>
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={styles.iconBtn}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
        </div>

        <nav className={styles.nav} aria-label="Admin navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className={styles.group}>
              <span className={`${styles.groupLabel} ${styles.label}`}>
                {group.heading}
              </span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`${styles.navBtn} ${isActive ? styles.isActive : ""}`}
                    aria-current={isActive ? "page" : undefined}
                    title={collapsed ? item.label : undefined}
                  >
                    <Icon size={18} aria-hidden="true" />
                    <span className={styles.label}>{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <button
          type="button"
          onClick={onLogout}
          className={`${styles.navBtn} ${styles.logoutBtn}`}
          title={collapsed ? "Sign out" : undefined}
        >
          <LogOut size={18} aria-hidden="true" />
          <span className={styles.label}>Sign out</span>
        </button>
      </aside>
    </div>
  );
}