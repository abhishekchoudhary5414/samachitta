"use client";

import { useEffect, useState } from "react";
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
  MessageCircle,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./CoachSidebar.module.css";

export type CoachTab = "overview" | "students" | "messages" | "availability" | "courses" | "notes" | "profile";

interface NavItem {
  id: CoachTab;
  label: string;
  hint: string;
  icon: LucideIcon;
}

const NAV_GROUPS: ReadonlyArray<{ heading: string; items: NavItem[] }> = [
  {
    heading: "Coach Space",
    items: [{ id: "overview", label: "Dashboard", hint: "Overview & sessions", icon: Sparkles }],
  },
  {
    heading: "Mentorship",
    items: [
      { id: "students", label: "My Students", hint: "Assigned students & Meet", icon: Users },
      { id: "messages", label: "Messages", hint: "Connect with assigned students", icon: MessageCircle },
      { id: "availability", label: "Availability", hint: "Weekly hours & slots", icon: Calendar },
      { id: "courses", label: "My Courses", hint: "Assigned programs", icon: BookOpen },
      { id: "notes", label: "Session Notes", hint: "Private coach notes", icon: NotebookPen },
    ],
  },
  {
    heading: "Account",
    items: [{ id: "profile", label: "My Profile", hint: "Bio & specializations", icon: User }],
  },
];

const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];
const LEAF_X = [28, 76, 122, 170, 214, 252];
const BIRDS = [90, 160, 226];
const FIREFLIES = [
  [64, 150],
  [212, 142],
  [98, 112],
  [186, 116],
  [156, 92],
];

/* ----------------------------- Scenery ----------------------------- */

function Cloud({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <ellipse className={styles.cloudShade} cx="0" cy="5" rx="32" ry="9" />
        <ellipse className={styles.cloud} cx="-10" cy="-1" rx="16" ry="10" />
        <ellipse className={styles.cloud} cx="9" cy="-5" rx="18" ry="12" />
        <ellipse className={styles.cloud} cx="0" cy="2" rx="30" ry="8" />
      </g>
    </g>
  );
}

function Tree({ x, base, height, radius }: { x: number; base: number; height: number; radius: number }) {
  return (
    <g>
      <rect className={styles.trunk} x={x - 3} y={base - height} width="6" height={height} rx="2" />
      <g className={styles.canopy}>
        <circle className={styles.canopyDark} cx={x} cy={base - height - 6} r={radius} />
        <circle className={styles.canopyLight} cx={x - radius * 0.7} cy={base - height + 8} r={radius * 0.7} />
        <circle className={styles.canopyLight} cx={x + radius * 0.7} cy={base - height + 8} r={radius * 0.7} />
      </g>
    </g>
  );
}

/** Animated nature backdrop (sky) and meditation scene (bottom). Decorative only. */
function Scenery() {
  return (
    <>
      <svg className={styles.sky} viewBox="0 0 280 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
        <circle className={styles.sunGlow} cx="214" cy="66" r="48" />
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line key={angle} className={styles.ray} x1="214" y1="34" x2="214" y2="22" transform={`rotate(${angle} 214 66)`} />
          ))}
        </g>
        <circle className={styles.sunCore} cx="214" cy="66" r="22" />

        <g className={styles.clouds}>
          <Cloud x={40} y={130} scale={1} />
          <Cloud x={20} y={270} scale={0.8} />
          <Cloud x={60} y={400} scale={1.2} />
          <Cloud x={30} y={540} scale={0.9} />
        </g>

        <g className={styles.birds}>
          {BIRDS.map((y) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <path className={styles.bird} d="M0 0 q5 -5 10 0 q5 -5 10 0" />
            </g>
          ))}
        </g>

        <g className={styles.leaves}>
          {LEAF_X.map((x) => (
            <ellipse key={x} className={styles.leaf} cx={x} cy="0" rx="5" ry="2.4" />
          ))}
        </g>
      </svg>

      <svg className={styles.ground} viewBox="0 0 280 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path className={styles.hillBack} d="M0 120 C45 92 95 112 145 96 C195 80 240 104 280 92 L280 240 L0 240 Z" />
        <Tree x={34} base={176} height={52} radius={20} />
        <Tree x={246} base={178} height={44} radius={16} />
        <path className={styles.hillMid} d="M0 152 C60 128 120 154 180 138 C230 126 260 144 280 136 L280 240 L0 240 Z" />
        <path className={styles.hillFront} d="M0 196 C50 182 100 192 140 190 C190 188 235 180 280 194 L280 240 L0 240 Z" />

        <ellipse className={styles.pond} cx="140" cy="198" rx="96" ry="17" />
        <ellipse className={styles.ripple} cx="140" cy="198" rx="44" ry="8" />
        <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="140" cy="198" rx="44" ry="8" />
        <ellipse className={styles.rock} cx="58" cy="204" rx="14" ry="7" />
        <ellipse className={styles.rockDark} cx="54" cy="201" rx="8" ry="4" />
        <ellipse className={styles.rock} cx="224" cy="208" rx="12" ry="6" />

        <g className={styles.figure}>
          <circle className={styles.aura} cx="140" cy="150" r="40" />
          <path className={styles.lotus} d="M100 188 Q120 176 140 188 Q160 176 180 188 Q160 198 140 194 Q120 198 100 188 Z" />
          <ellipse className={styles.legs} cx="140" cy="176" rx="28" ry="9" />
          <path className={styles.robe} d="M124 176 C124 144 156 144 156 176 Z" />
          <path className={styles.arm} d="M127 154 Q118 168 130 176" />
          <path className={styles.arm} d="M153 154 Q162 168 150 176" />
          <circle className={styles.skin} cx="140" cy="174" r="3.5" />
          <circle className={styles.skin} cx="140" cy="139" r="9" />
          <path className={styles.hair} d="M131 137 A9 9 0 0 1 149 137 Q140 132 131 137 Z" />
        </g>

        <g className={styles.fireflies}>
          {FIREFLIES.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} className={styles.firefly} cx={cx} cy={cy} r="2" />
          ))}
        </g>
      </svg>
    </>
  );
}

/* ----------------------------- Component ----------------------------- */

function Brand() {
  return (
    <Link href="/" className={styles.brand} aria-label="SamaChitta home">
      <span className={styles.mark}>
        <img src="/logo/logo.svg" alt="" className={styles.logo} />
      </span>
      <span className={styles.brandText}>
        <span className={styles.name}>SamaChitta</span>
        <span className={styles.tagline}>Life Coach Portal</span>
      </span>
    </Link>
  );
}

interface Props {
  activeTab: CoachTab;
  onSelectTab: (tab: CoachTab) => void;
  onLogout: () => void;
}

export default function CoachSidebar({ activeTab, onSelectTab, onLogout }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [messageUnread, setMessageUnread] = useState(0);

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

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleSelect = (tab: CoachTab) => {
    onSelectTab(tab);
    setMobileOpen(false);
  };

  return (
    <>
      <div className={styles.mobileBar}>
        <Brand />
        <button
          type="button"
          className={styles.iconBtn}
          onClick={() => setMobileOpen(true)}
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
        >
          <Menu size={18} aria-hidden="true" />
        </button>
      </div>

      {mobileOpen && (
        <button type="button" className={styles.backdrop} aria-label="Close navigation" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={styles.sidebar} data-collapsed={collapsed} data-open={mobileOpen} aria-label="Life Coach navigation">
        <Scenery />

        <div className={styles.topRow}>
          <Brand />
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.collapseBtn}`}
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-pressed={collapsed}
          >
            {collapsed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
          </button>
          <button
            type="button"
            className={`${styles.iconBtn} ${styles.closeBtn}`}
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <nav className={styles.nav}>
          {NAV_GROUPS.map((group) => (
            <div key={group.heading} className={styles.group}>
              <p className={styles.groupHeading}>{group.heading}</p>
              <div className={styles.groupList}>
                {group.items.map(({ id, label, hint, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    className={styles.item}
                    aria-current={activeTab === id ? "page" : undefined}
                    title={collapsed ? label : undefined}
                    onClick={() => handleSelect(id)}
                  >
                    <span className={styles.itemIcon}>
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span className={styles.itemText}>
                      <span className={styles.itemLabel}>{label}</span>
                      <span className={styles.itemHint}>{hint}</span>
                    </span>
                    {id === "messages" && messageUnread > 0 && (
                      <span className={styles.messageBadge} aria-label={`${messageUnread} unread messages`}>{messageUnread > 99 ? "99+" : messageUnread}</span>
                    )}
                    <ChevronRight size={15} className={styles.chevron} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className={styles.footer}>
          <button type="button" className={styles.logoutBtn} onClick={onLogout} title={collapsed ? "Sign Out" : undefined}>
            <LogOut size={17} aria-hidden="true" />
            <span className={styles.logoutText}>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}