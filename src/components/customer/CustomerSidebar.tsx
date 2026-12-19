"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import {
  BookOpen,
  Bell,
  Calendar,
  ChevronRight,
  CreditCard,
  HeartPulse,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./CustomerSidebar.module.css";

export type CustomerTab =
  | "overview"
  | "courses"
  | "assessments"
  | "bookings"
  | "orders"
  | "notifications"
  | "profile";

export interface NavItem {
  id: CustomerTab;
  label: string;
  hint: string;
  icon: LucideIcon;
}

export const NAV_GROUPS: ReadonlyArray<{ heading: string; items: NavItem[] }> = [
  {
    heading: "Your Space",
    items: [
      { id: "overview", label: "Dashboard", hint: "Your journey at a glance", icon: Sparkles },
    ],
  },
  {
    heading: "Learn & Grow",
    items: [
      { id: "courses", label: "My Courses", hint: "Meditation & manifestation", icon: BookOpen },
      { id: "assessments", label: "Wellness Checkup", hint: "Scores, PDFs & checkups", icon: HeartPulse },
    ],
  },
  {
    heading: "Your Schedule",
    items: [
      { id: "bookings", label: "My Bookings", hint: "Make time for stillness", icon: Calendar },
    ],
  },
  {
    heading: "My Account",
    items: [
      { id: "orders", label: "My Orders", hint: "Your purchase history", icon: CreditCard },
      { id: "notifications", label: "Notifications", hint: "Updates & reminders", icon: Bell },
      { id: "profile", label: "My Profile", hint: "Your personal details", icon: User },
    ],
  },
];

function SidebarBrand() {
  return (
    <Link href="/" className={styles.brand} aria-label="SamaChitta home">
      <span className={styles.mark}>
        <img src="/logo/logo.svg" alt="SamaChitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
      </span>
      <span className={styles.brandText}>
        <span className={styles.name}>SamaChitta</span>
        <span className={styles.tagline}>Meditate. Manifest. Grow.</span>
      </span>
    </Link>
  );
}

function SidebarNav({
  activeTab,
  collapsed,
  onSelect,
}: {
  activeTab: CustomerTab;
  collapsed: boolean;
  onSelect: (tab: CustomerTab) => void;
}) {
  const id = useId();

  return (
    <nav className={styles.nav} aria-label="Customer dashboard">
      {NAV_GROUPS.map((group, index) => (
        <div key={group.heading} className={styles.group}>
          <p id={`${id}-${index}`} className={styles.groupLabel}>
            {group.heading}
          </p>
          <ul className={styles.list} aria-labelledby={`${id}-${index}`}>
            {group.items.map(({ id: tab, label, hint, icon: Icon }) => (
              <li key={tab}>
                <button
                  type="button"
                  onClick={() => onSelect(tab)}
                  className={styles.item}
                  aria-current={activeTab === tab ? "page" : undefined}
                  aria-label={label}
                  title={collapsed ? label : undefined}
                >
                  <span className={styles.icon}>
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <span className={styles.text}>
                    <span className={styles.label}>{label}</span>
                    <span className={styles.hint}>{hint}</span>
                  </span>
                  <ChevronRight size={16} className={styles.chevron} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

const PETAL = "M100 150C78 126 78 92 100 66c22 26 22 60 0 84Z";

function SidebarDecor() {
  return (
    <svg
      className={styles.decor}
      viewBox="0 0 200 200"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.orbit}>
        <circle cx="100" cy="108" r="78" strokeDasharray="2 7" />
        <circle cx="100" cy="30" r="3" fill="currentColor" />
        <circle cx="178" cy="108" r="2" fill="currentColor" />
      </g>
      <circle cx="100" cy="108" r="60" />
      {[-64, -32, 0, 32, 64].map((angle) => (
        <path key={angle} d={PETAL} transform={`rotate(${angle} 100 150)`} />
      ))}
      <path d="M30 156q35 18 70 0t70 0M48 170q26 12 52 0t52 0" strokeLinecap="round" />
    </svg>
  );
}

/* Keep in sync with the breakpoint in the CSS Modules */
const MOBILE_QUERY = "(max-width: 960px)";

export default function CustomerSidebar({
  activeTab,
  onSelectTab,
  onLogout,
}: {
  activeTab: CustomerTab;
  onSelectTab: (tab: CustomerTab) => void;
  onLogout: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const drawerId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    const toggle = toggleRef.current;
    const query = window.matchMedia(MOBILE_QUERY);
    const closeOnDesktop = () => {
      if (!query.matches) setMobileOpen(false);
    };

    closeRef.current?.focus();
    query.addEventListener("change", closeOnDesktop);

    return () => {
      query.removeEventListener("change", closeOnDesktop);
      toggle?.focus();
    };
  }, [mobileOpen]);

  const handleSelect = (tab: CustomerTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  /* Escape closes the drawer; Tab stays inside it */
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!mobileOpen) return;
    if (event.key === "Escape") {
      setMobileOpen(false);
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("a[href], button")
    ).filter((element) => element.offsetParent !== null);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <header className={styles.mobileBar}>
        <SidebarBrand />
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setMobileOpen(true)}
          className={styles.iconBtn}
          aria-label="Open dashboard menu"
          aria-expanded={mobileOpen}
          aria-controls={drawerId}
        >
          <Menu size={20} aria-hidden="true" />
        </button>
      </header>

      {mobileOpen && (
        <div
          className={styles.backdrop}
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        id={drawerId}
        className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ""}`}
        data-collapsed={collapsed}
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen || undefined}
        aria-label="Dashboard menu"
        onKeyDown={handleKeyDown}
      >
        <div className={styles.topRow}>
          <SidebarBrand />
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className={`${styles.iconBtn} ${styles.collapseBtn}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={17} aria-hidden="true" />
            )}
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setMobileOpen(false)}
            className={`${styles.iconBtn} ${styles.closeBtn}`}
            aria-label="Close dashboard menu"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <SidebarNav activeTab={activeTab} collapsed={collapsed} onSelect={handleSelect} />

        <button
          type="button"
          onClick={onLogout}
          className={styles.logoutBtn}
          aria-label="Sign Out"
          title={collapsed ? "Sign Out" : undefined}
        >
          <LogOut size={17} aria-hidden="true" />
          <span className={styles.logoutText}>Sign Out</span>
        </button>

        <SidebarDecor />
      </aside>
    </>
  );
}