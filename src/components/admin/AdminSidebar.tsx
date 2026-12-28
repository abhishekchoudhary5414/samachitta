"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  BookOpen,
  CreditCard,
  Users,
  Bell,
  Mail,
  MessageSquare,
  MousePointerClick,
  UserPlus,
  LogOut,
  Sparkles,
  Video,
  TicketPercent,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  SearchCheck,
  Search,
  FileStack,
  ClipboardCheck,
  ShieldCheck,
  Activity,
  BarChart3,
  Globe2,
  Settings2,
} from "lucide-react";
import styles from "./AdminSidebar.module.css";

export type AdminTab =
  | "overview"
  | "courses"
  | "orders"
  | "customers"
  | "leads"
  | "contacts"
  | "messaging"
  | "clicks"
  | "notifications"
  | "email"
  | "assessments"
  | "meetings"
  | "enrollments"
  | "coaches"
  | "blogs"
  | "drive"
  | "analytics"
  | "create_course"
  | "categories"
  | "coupons"
  | "social_media"
  | "ably_usage"
  | "direct_chat"
  | "seo"
  | "free_resources"
  | "search_console"
  | "google_analytics"
  | "google_analytics_admin"
  | "google_tag_manager"
  | "google_oauth_verification"
  | "api_status";

const NAV_GROUPS: Array<{
  heading: string;
  items: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }>;
}> = [
  {
    heading: "Overview",
    items: [
      { id: "overview", label: "Dashboard", icon: LayoutDashboard },
      { id: "assessments", label: "Assessments & Scores", icon: ClipboardCheck },
    ],
  },
  {
    heading: "Free Resources",
    items: [
      { id: "free_resources", label: "Resources", icon: FileStack },
    ],
  },
  {
    heading: "Management",
    items: [
      { id: "courses", label: "Course Management", icon: BookOpen },
      { id: "categories", label: "Categories Management", icon: BookOpen },
      { id: "blogs", label: "Blog Management", icon: BookOpen },
      { id: "social_media", label: "Social Media", icon: Sparkles },
      { id: "meetings", label: "Session & Meeting Management", icon: Video },
      { id: "coaches", label: "Life Coach Management", icon: Users },
    ],
  },
  {
    heading: "Customers & commerce",
    items: [
      { id: "enrollments", label: "Enrolled Courses", icon: Users },
      { id: "coupons", label: "Coupons & Discounts", icon: TicketPercent },
      { id: "orders", label: "Orders & payments", icon: CreditCard },
      { id: "customers", label: "Customers", icon: Users },
    ],
  },
  {
    heading: "Communication",
    items: [
      { id: "direct_chat", label: "Direct Chat", icon: MessageSquare },
      { id: "email", label: "Email & SMTP", icon: Mail },
    ],
  },
  {
    heading: "System",
    items: [
      { id: "api_status", label: "API Status", icon: Activity },
    ],
  },
  {
    heading: "Audience & activity",
    items: [
      { id: "leads", label: "Lead Magnet Data", icon: UserPlus },
      { id: "contacts", label: "Contact Data", icon: MessageSquare },
      { id: "clicks", label: "WhatsApp & Email Logs", icon: MousePointerClick },
      { id: "notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    heading: "Analytics",
    items: [
      { id: "analytics", label: "Internal Analytics", icon: LayoutDashboard },
      { id: "ably_usage", label: "Ably Usage", icon: Sparkles },
      { id: "seo", label: "SEO, AEO & GEO", icon: SearchCheck },
      { id: "search_console", label: "Google Search Console", icon: SearchCheck },
      { id: "google_analytics", label: "Google Analytics", icon: BarChart3 },
      { id: "google_analytics_admin", label: "Google Analytics Admin", icon: Settings2 },
      { id: "google_tag_manager", label: "Google Tag Manager", icon: Globe2 },
      { id: "google_oauth_verification", label: "Google OAuth Verification", icon: ShieldCheck },
      { id: "drive", label: "Drive Storage", icon: Sparkles },
    ],
  },
];

/** Small animated landscape pinned to the bottom of the sidebar. */
function SidebarScene() {
  return (
    <svg className={styles.scene} viewBox="0 0 240 110" aria-hidden="true" focusable="false">
      <circle className={styles.sunHalo} cx="190" cy="30" r="20" />
      <circle className={styles.sun} cx="190" cy="30" r="11" />
      <path className={styles.bird} d="M110 26q4-5 8 0q4-5 8 0" />

      <path className={styles.hillBack} d="M0 80Q60 52 120 70T240 62V110H0Z" />
      <path className={styles.hillFront} d="M0 94Q70 74 140 90T240 84V110H0Z" />

      <g transform="translate(52 90)">
        <g className={styles.tree}>
          <rect className={styles.trunk} x="-3" y="-22" width="6" height="22" rx="2" />
          <circle className={styles.crownDark} cy="-34" r="16" />
          <circle className={styles.crownLight} cx="-9" cy="-26" r="10" />
          <circle className={styles.crownLight} cx="9" cy="-26" r="10" />
        </g>
      </g>

      <ellipse className={styles.pond} cx="168" cy="99" rx="46" ry="7" />
      <g transform="translate(168 99)">
        <g className={styles.lotus}>
          <path d="M0 0C-5-3-5-9 0-13C5-9 5-3 0 0Z" transform="rotate(-40)" />
          <path d="M0 0C-5-3-5-9 0-13C5-9 5-3 0 0Z" transform="rotate(40)" />
          <path d="M0 0C-5-3-5-9 0-13C5-9 5-3 0 0Z" />
        </g>
      </g>

      {[96, 118].map((x) => (
        <g key={x} transform={`translate(${x} 106)`}>
          <g className={styles.blades}>
            <path d="M0 0Q-2-8-6-12M0 0Q1-10 4-14M0 0Q4-6 8-9" />
          </g>
        </g>
      ))}

      {[[30, 50], [86, 62], [140, 52]].map(([x, y], i) => (
        <circle key={x} className={`${styles.spark} ${styles[`d${i}`]}`} cx={x} cy={y} r="1.8" />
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
  const [messageUnread, setMessageUnread] = useState(0);
  const [navSearch, setNavSearch] = useState("");
  const navSearchRef = useRef<HTMLInputElement>(null);

  const searchTerm = navSearch.trim().toLocaleLowerCase();
  const visibleGroups = NAV_GROUPS.map((group) => ({
    ...group,
    items: !searchTerm || group.heading.toLocaleLowerCase().includes(searchTerm)
      ? group.items
      : group.items.filter((item) => item.label.toLocaleLowerCase().includes(searchTerm)),
  })).filter((group) => group.items.length > 0);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    const loadUnread = () => {
      void fetch("/api/messages/conversations", { cache: "no-store" })
        .then((response) => response.ok ? response.json() : null)
        .then((data) => setMessageUnread(typeof data?.totalUnread === "number" ? data.totalUnread : 0))
        .catch(() => undefined);
    };
    loadUnread();
    const onUpdated = (event: Event) => setMessageUnread(Number((event as CustomEvent<number>).detail) || 0);
    window.addEventListener("messages-updated", onUpdated);
    return () => window.removeEventListener("messages-updated", onUpdated);
  }, []);

  const handleSelect = (tab: AdminTab) => {
    setNavSearch("");
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <div className={styles.root}>
      <div className={styles.mobileBar}>
        <Link href="/" className={styles.mobileBrand}>
          <span className={styles.logo}>
            <img src="/logo/logo.svg" alt="SamaChitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </span>
          <span>SamaChitta Admin</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className={styles.barBtn}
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
        <div className={styles.topRow}>
          <Link href="/" className={styles.brand}>
            <span className={styles.logo}>
              <img src="/logo/logo.svg" alt="SamaChitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </span>
            <span className={`${styles.brandText} ${styles.label}`}>
              <strong>SamaChitta</strong>
              <small>Admin</small>
            </span>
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
          <div className={styles.navSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              ref={navSearchRef}
              className={styles.navSearchInput}
              type="search"
              value={navSearch}
              onChange={(event) => setNavSearch(event.target.value)}
              placeholder="Where do you want to go?"
              aria-label="Search admin pages"
            />
            {navSearch && (
              <button type="button" onClick={() => setNavSearch("")} aria-label="Clear admin page search">
                <X size={15} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              className={styles.navSearchExpand}
              aria-label="Expand sidebar to search admin pages"
              title="Search admin pages"
              onClick={() => {
                setCollapsed(false);
                window.requestAnimationFrame(() => navSearchRef.current?.focus());
              }}
            >
              <Search size={17} aria-hidden="true" />
            </button>
          </div>
          {visibleGroups.map((group) => {
            const effectiveTab = activeTab === "create_course" ? "courses" : activeTab;
            const groupActive = group.items.some((item) => item.id === effectiveTab);
            return (
              <div key={group.heading} className={styles.group}>
                <span
                  className={`${styles.groupLabel} ${styles.label} ${
                    groupActive ? styles.groupActive : ""
                  }`}
                >
                  {group.heading}
                </span>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = effectiveTab === item.id;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          handleSelect(item.id);
                        }}
                        className={`${styles.navBtn} ${isActive ? styles.isActive : ""}`}
                        aria-current={isActive ? "page" : undefined}
                        title={collapsed ? item.label : undefined}
                      >
                        <span className={styles.navIcon}>
                          <Icon size={17} aria-hidden="true" />
                        </span>
                        <span className={styles.label}>{item.label}</span>
                        {item.id === "messaging" && messageUnread > 0 && (
                          <span className={styles.messageBadge} aria-label={`${messageUnread} unread messages`}>{messageUnread > 99 ? "99+" : messageUnread}</span>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            );
          })}
          {searchTerm && visibleGroups.length === 0 && (
            <p className={styles.navSearchEmpty} role="status">No admin pages match “{navSearch.trim()}”.</p>
          )}
        </nav>

        <div className={styles.foot}>
          <SidebarScene />
          <button
            type="button"
            onClick={onLogout}
            className={styles.logoutBtn}
            title={collapsed ? "Sign out" : undefined}
          >
            <LogOut size={18} aria-hidden="true" />
            <span className={styles.label}>Sign out</span>
          </button>
        </div>
      </aside>
    </div>
  );
}