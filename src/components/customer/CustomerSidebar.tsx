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
  Bookmark,
  MessageCircle,
  User,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import styles from "./CustomerSidebar.module.css";

export type CustomerTab =
  | "overview"
  | "courses"
  | "assessments"
  | "my_collection"
  | "bookings"
  | "coaches"
  | "orders"
  | "messages"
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
    items: [{ id: "overview", label: "Dashboard", hint: "Your journey at a glance", icon: Sparkles }],
  },
  {
    heading: "Learn & Grow",
    items: [
      { id: "courses", label: "My Courses", hint: "Meditation & manifestation", icon: BookOpen },
      { id: "assessments", label: "Wellness Checkup", hint: "Scores, PDFs & checkups", icon: HeartPulse },
      { id: "my_collection", label: "My Collection", hint: "All your liked content", icon: Bookmark },
    ],
  },
  {
    heading: "Your Schedule",
    items: [
      { id: "bookings", label: "My Sessions", hint: "Make time for stillness", icon: Calendar },
      { id: "coaches", label: "Life Coaches", hint: "My coaches & browse all", icon: Users },
    ],
  },
  {
    heading: "My Account",
    items: [
      { id: "orders", label: "My Orders", hint: "Your purchase history", icon: CreditCard },
      { id: "messages", label: "Messages", hint: "Connect with your coach", icon: MessageCircle },
      { id: "notifications", label: "Notifications", hint: "Updates & reminders", icon: Bell },
      { id: "profile", label: "My Profile", hint: "Your personal details", icon: User },
    ],
  },
];

/* ----------------------------- Scenery ----------------------------- */

const RINGS = [0, 1, 2];
const MIST_Y = [250, 430, 600];
const BUTTERFLIES = [310, 470, 120];
const LANTERN_X = [38, 112, 176, 242, 150];

const LOTUS_ANGLES = [-52, -26, 0, 26, 52];

function Lotus({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse className={styles.lotusPad} cx="0" cy="3" rx="15" ry="4" />
      <g className={styles.lotus}>
        {LOTUS_ANGLES.map((angle) => (
          <ellipse key={angle} className={styles.petal} cx="0" cy="-7" rx="4" ry="8" transform={`rotate(${angle})`} />
        ))}
        <circle className={styles.lotusCore} cx="0" cy="-2" r="2.4" />
      </g>
    </g>
  );
}

function Diya({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.diya}>
        <circle className={styles.diyaGlow} cx="0" cy="-4" r="9" />
        <ellipse className={styles.diyaBoat} cx="0" cy="3" rx="7" ry="3" />
        <path className={styles.flame} d="M0 -9 Q4 -3 0 1 Q-4 -3 0 -9 Z" />
      </g>
    </g>
  );
}

function Reed({ x, lean }: { x: number; lean: number }) {
  return (
    <g className={styles.reed}>
      <path className={styles.reedStem} d={`M${x} 178 Q${x - lean} 150 ${x + lean} 130`} />
      <ellipse className={styles.cattail} cx={x + lean} cy="127" rx="2.2" ry="6" />
    </g>
  );
}

/** Animated misty-lake backdrop (sky) and lotus lake scene (bottom). Decorative only. */
function Scenery() {
  return (
    <>
      <svg className={styles.sky} viewBox="0 0 280 800" preserveAspectRatio="xMidYMin slice" aria-hidden="true" focusable="false">
        <circle className={styles.sunGlow} cx="140" cy="112" r="66" />
        {RINGS.map((ring) => (
          <circle key={ring} className={styles.ring} cx="140" cy="112" r="40" />
        ))}
        <circle className={styles.sunCore} cx="140" cy="112" r="26" />

        <g className={styles.mist}>
          {MIST_Y.map((y) => (
            <ellipse key={y} className={styles.mistBand} cx="140" cy={y} rx="110" ry="13" />
          ))}
        </g>

        <g className={styles.butterflies}>
          {BUTTERFLIES.map((y) => (
            <g key={y} transform={`translate(0 ${y})`}>
              <g className={styles.butterfly}>
                <ellipse className={styles.wing} cx="-4" cy="0" rx="4" ry="5.5" />
                <ellipse className={styles.wing} cx="4" cy="0" rx="4" ry="5.5" />
              </g>
            </g>
          ))}
        </g>

        <g className={styles.lanterns}>
          {LANTERN_X.map((x) => (
            <g key={x} transform={`translate(${x} 820)`}>
              <g className={styles.lantern}>
                <circle className={styles.lanternGlow} cx="0" cy="0" r="11" />
                <rect className={styles.lanternBody} x="-3.5" y="-5" width="7" height="10" rx="2" />
              </g>
            </g>
          ))}
        </g>
      </svg>

      <svg className={styles.ground} viewBox="0 0 280 260" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path className={styles.mountain} d="M-10 150 L50 80 L92 130 L132 66 L190 140 L232 96 L290 150 L290 260 L-10 260 Z" />
        <path className={styles.snow} d="M132 66 L121 85 L128 80 L133 86 L139 80 L143 85 Z" />
        <path className={styles.snow} d="M50 80 L41 94 L47 90 L51 95 L56 90 L59 94 Z" />
        <path className={styles.snow} d="M232 96 L224 108 L229 105 L233 109 L237 105 L240 108 Z" />

        <path className={styles.hill} d="M0 168 C50 148 100 170 150 156 C200 142 250 164 280 154 L280 260 L0 260 Z" />

        <g>
          <rect className={styles.templeWall} x="231" y="146" width="10" height="12" />
          <path className={styles.templeRoof} d="M226 146 L236 137 L246 146 Z" />
          <rect className={styles.templeWall} x="233" y="130" width="6" height="7" />
          <path className={styles.templeRoof} d="M229 130 L236 122 L243 130 Z" />
        </g>

        <path className={styles.stream} d="M176 152 L176 172" />

        <path className={styles.lake} d="M0 172 Q70 164 140 172 T280 170 L280 260 L0 260 Z" />
        <path className={styles.lakeDeep} d="M0 214 Q70 206 140 214 T280 212 L280 260 L0 260 Z" />
        <path className={styles.shimmer} d="M40 182 h22" />
        <path className={styles.shimmer} d="M196 194 h26" />
        <path className={styles.shimmer} d="M108 206 h20" />

        <ellipse className={styles.stoneDark} cx="30" cy="172" rx="13" ry="5" />
        <ellipse className={styles.stone} cx="30" cy="166" rx="10" ry="4" />
        <ellipse className={styles.stoneDark} cx="30" cy="161" rx="7" ry="3" />

        <Reed x={12} lean={4} />
        <Reed x={22} lean={-3} />
        <Reed x={262} lean={-4} />
        <Reed x={270} lean={3} />

        <Lotus x={78} y={186} scale={1} />
        <Lotus x={150} y={194} scale={1.25} />
        <Lotus x={214} y={182} scale={0.9} />
        <Diya x={114} y={180} />
        <Diya x={186} y={190} />
      </svg>
    </>
  );
}

/* ----------------------------- Component ----------------------------- */

function SidebarBrand() {
  return (
    <Link href="/" className={styles.brand} aria-label="SamaChitta home">
      <span className={styles.mark}>
        <img src="/logo/logo.svg" alt="" className={styles.logo} />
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
  messageUnread,
}: {
  activeTab: CustomerTab;
  collapsed: boolean;
  onSelect: (tab: CustomerTab) => void;
  messageUnread: number;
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
                  {tab === "messages" && messageUnread > 0 && (
                    <span className={styles.messageBadge} aria-label={`${messageUnread} unread messages`}>{messageUnread > 99 ? "99+" : messageUnread}</span>
                  )}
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

/* Keep in sync with the breakpoint in the CSS Modules */
const MOBILE_QUERY = "(max-width: 960px)";

interface Props {
  activeTab: CustomerTab;
  onSelectTab: (tab: CustomerTab) => void;
  onLogout: () => void;
}

export default function CustomerSidebar({ activeTab, onSelectTab, onLogout }: Props) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [messageUnread, setMessageUnread] = useState(0);
  const drawerId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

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

    const focusable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a[href], button")).filter(
      (element) => element.offsetParent !== null
    );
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

      {mobileOpen && <div className={styles.backdrop} onClick={() => setMobileOpen(false)} aria-hidden="true" />}

      <aside
        id={drawerId}
        className={`${styles.sidebar} ${mobileOpen ? styles.mobileOpen : ""}`}
        data-collapsed={collapsed}
        role={mobileOpen ? "dialog" : undefined}
        aria-modal={mobileOpen || undefined}
        aria-label="Dashboard menu"
        onKeyDown={handleKeyDown}
      >
        <Scenery />

        <div className={styles.topRow}>
          <SidebarBrand />
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            className={`${styles.iconBtn} ${styles.collapseBtn}`}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <PanelLeftOpen size={17} aria-hidden="true" /> : <PanelLeftClose size={17} aria-hidden="true" />}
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

        <SidebarNav activeTab={activeTab} collapsed={collapsed} onSelect={handleSelect} messageUnread={messageUnread} />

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
      </aside>
    </>
  );
}