"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Calendar,
  ChevronRight,
  LogOut,
  Menu,
  NotebookPen,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./CoachSidebar.module.css";

export type CoachTab =
  | "overview"
  | "students"
  | "availability"
  | "courses"
  | "notes"
  | "profile";

interface NavItem {
  id: CoachTab;
  label: string;
  hint: string;
  icon: LucideIcon;
}

const NAV_GROUPS: ReadonlyArray<{ heading: string; items: NavItem[] }> = [
  {
    heading: "Coach Space",
    items: [
      { id: "overview", label: "Dashboard", hint: "Overview & sessions", icon: Sparkles },
    ],
  },
  {
    heading: "Mentorship",
    items: [
      { id: "students", label: "My Students", hint: "Assigned students & Meet", icon: Users },
      { id: "availability", label: "Availability", hint: "Weekly hours & slots", icon: Calendar },
      { id: "courses", label: "My Courses", hint: "Assigned programs", icon: BookOpen },
      { id: "notes", label: "Session Notes", hint: "Private coach notes", icon: NotebookPen },
    ],
  },
  {
    heading: "Account",
    items: [
      { id: "profile", label: "My Profile", hint: "Bio & specializations", icon: User },
    ],
  },
];

export default function CoachSidebar({
  activeTab,
  onSelectTab,
  onLogout,
}: {
  activeTab: CoachTab;
  onSelectTab: (tab: CoachTab) => void;
  onLogout: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSelect = (tab: CoachTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
      <div className={styles.mobileBar}>
        <Link href="/" className={styles.brand} aria-label="Samachitta home">
          <span className={styles.mark}>
            <img src="/logo/logo.svg" alt="Samachitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
          </span>
          <span className={styles.brandText}>
            <span className={styles.name}>Samachitta</span>
            <span className={styles.tagline}>Life Coach Portal</span>
          </span>
        </Link>
        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      <aside
        className={styles.sidebar}
        data-collapsed={collapsed}
        data-open={mobileOpen}
        aria-label="Life Coach navigation"
      >
        <div className={styles.topRow}>
          <Link href="/" className={styles.brand} aria-label="Samachitta home">
            <span className={styles.mark}>
              <img src="/logo/logo.svg" alt="Samachitta" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
            </span>
            {!collapsed && (
              <span className={styles.brandText}>
                <span className={styles.name}>Samachitta</span>
                <span className={styles.tagline}>Life Coach Portal</span>
              </span>
            )}
          </Link>

          <button
            type="button"
            className={`${styles.iconBtn} ${styles.collapseBtn}`}
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={17} />
            ) : (
              <PanelLeftClose size={17} />
            )}
          </button>
        </div>

        <nav className={styles.nav}>
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className={styles.group}>
              {!collapsed && (
                <div className={styles.groupHeading}>{group.heading}</div>
              )}
              <div className={styles.groupList}>
                {group.items.map(({ id, label, hint, icon: Icon }) => {
                  const isActive = activeTab === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelect(id)}
                      className={styles.item}
                      data-active={isActive}
                      title={collapsed ? label : undefined}
                    >
                      <span className={styles.itemIcon}>
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      {!collapsed && (
                        <>
                          <span className={styles.itemText}>
                            <span className={styles.itemLabel}>{label}</span>
                            <span className={styles.itemHint}>{hint}</span>
                          </span>
                          <ChevronRight
                            size={15}
                            className={styles.chevron}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className={styles.footer}>
          <button
            type="button"
            onClick={onLogout}
            className={styles.logoutBtn}
            title={collapsed ? "Sign Out" : undefined}
          >
            <LogOut size={17} aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
