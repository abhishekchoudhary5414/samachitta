"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Award,
  Bell,
  BellOff,
  CalendarDays,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  UserPlus,
} from "lucide-react";
import styles from "./AdminNotifications.module.css";

export interface AdminNotificationItem {
  id: string;
  category: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

interface AdminNotificationsProps {
  leadsCount: number;
  contactsCount: number;
  bookingsCount: number;
  ordersCount: number;
}

const ALL = "ALL";
const PAGE_SIZES = [10, 20, 0]; // 0 = show all

const CATEGORIES: { name: string; Icon: LucideIcon; tone: string }[] = [
  { name: "Registration", Icon: UserPlus, tone: styles.toneLeaf },
  { name: "Purchase", Icon: ShoppingBag, tone: styles.toneSun },
  { name: "Meeting", Icon: CalendarDays, tone: styles.toneWater },
  { name: "Enquiry", Icon: MessageCircleQuestion, tone: styles.toneWater },
  { name: "Assessment", Icon: ClipboardCheck, tone: styles.toneLeaf },
  { name: "Completion", Icon: Award, tone: styles.toneSun },
  { name: "Security", Icon: ShieldCheck, tone: styles.toneLeaf },
];

const CATEGORY_MAP = new Map(CATEGORIES.map((c) => [c.name, c]));

/* Seamless wave: period 400, animated by translating exactly one period. */
const wavePath = (y: number, amp: number) =>
  `M-400 ${y} q100 ${-amp} 200 0 ${"t200 0 ".repeat(15)}V240 H-400 Z`;

const WAVES = [
  { d: wavePath(104, 20), className: styles.waveDeep },
  { d: wavePath(124, 16), className: styles.waveMid },
  { d: wavePath(142, 12), className: styles.waveLight },
];

const LEAVES = [0, 1, 2, 3, 4];

/* ---------- Decorative scenery (aria-hidden, no pointer events) ---------- */

function SkyScene() {
  return (
    <svg
      className={styles.sky}
      viewBox="0 0 1200 300"
      preserveAspectRatio="xMidYMin slice"
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.sun}>
        <circle className={styles.sunGlow} cx="150" cy="90" r="90" />
        <g className={styles.sunRays}>
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              className={styles.sunRay}
              x1="150"
              y1="90"
              x2="150"
              y2="18"
              transform={`rotate(${i * 30} 150 90)`}
            />
          ))}
        </g>
        <circle className={styles.sunCore} cx="150" cy="90" r="32" />
      </g>

      <g className={styles.cloudA}>
        <ellipse className={styles.cloudShade} cx="800" cy="84" rx="84" ry="20" />
        <ellipse className={styles.cloud} cx="780" cy="72" rx="60" ry="25" />
        <ellipse className={styles.cloud} cx="836" cy="78" rx="46" ry="19" />
      </g>

      <g className={styles.cloudB}>
        <ellipse className={styles.cloudShade} cx="440" cy="56" rx="62" ry="15" />
        <ellipse className={styles.cloud} cx="424" cy="48" rx="44" ry="18" />
        <ellipse className={styles.cloud} cx="468" cy="54" rx="34" ry="14" />
      </g>

      {LEAVES.map((i) => (
        <path
          key={i}
          className={`${styles.leaf} ${styles[`leaf${i}`]}`}
          d="M0 0 C8 -10 20 -8 24 0 C16 10 6 10 0 0 Z"
        />
      ))}
    </svg>
  );
}

function GroundScene() {
  return (
    <svg
      className={styles.ground}
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      {/* Mountains and hills */}
      <path
        className={styles.mountain}
        d="M0 130 L140 50 L260 120 L380 40 L520 125 L660 60 L800 130 L940 45 L1080 120 L1200 70 V240 H0 Z"
      />
      <path
        className={styles.hillNear}
        d="M0 160 C200 110 360 150 560 150 C760 150 900 100 1200 150 V240 H0 Z"
      />

      {/* Trees */}
      <g className={styles.tree}>
        <rect className={styles.trunk} x="1012" y="112" width="12" height="62" rx="4" />
        <g className={styles.canopy}>
          <circle className={styles.foliageDark} cx="1018" cy="96" r="34" />
          <circle className={styles.foliage} cx="994" cy="108" r="22" />
          <circle className={styles.foliage} cx="1044" cy="108" r="24" />
        </g>
      </g>
      <g className={styles.treeSmall}>
        <rect className={styles.trunk} x="96" y="128" width="9" height="44" rx="3" />
        <g className={styles.canopy}>
          <circle className={styles.foliage} cx="100" cy="116" r="24" />
          <circle className={styles.foliageDark} cx="116" cy="124" r="16" />
        </g>
      </g>

      {/* Meditating figure on stacked stones */}
      <g transform="translate(330 0)">
        <ellipse className={styles.rockDark} cx="0" cy="176" rx="64" ry="16" />
        <ellipse className={styles.rock} cx="0" cy="168" rx="54" ry="13" />
        <g className={styles.figure}>
          <circle className={styles.aura} cx="0" cy="124" r="50" />
          <path
            className={styles.robe}
            d="M-40 164 C-26 146 26 146 40 164 C18 172 -18 172 -40 164 Z"
          />
          <path
            className={styles.robe}
            d="M-18 150 C-20 124 -12 106 0 106 C12 106 20 124 18 150 Z"
          />
          <circle className={styles.skin} cx="0" cy="94" r="12" />
          <path
            className={styles.hair}
            d="M-12 92 C-12 80 12 80 12 92 C7 87 -7 87 -12 92 Z"
          />
        </g>
      </g>

      {/* Lotus */}
      <g transform="translate(760 150)">
        <g className={styles.lotus}>
          <path className={styles.petalBack} d="M0 0 C-22 -10 -26 -36 0 -50 C26 -36 22 -10 0 0 Z" />
          <path className={styles.petal} d="M0 0 C-34 2 -48 -18 -42 -34 C-18 -28 -4 -16 0 0 Z" />
          <path className={styles.petal} d="M0 0 C34 2 48 -18 42 -34 C18 -28 4 -16 0 0 Z" />
          <path className={styles.petalFront} d="M0 0 C-12 -6 -14 -26 0 -38 C14 -26 12 -6 0 0 Z" />
        </g>
      </g>

      {/* Water */}
      {WAVES.map((wave) => (
        <path key={wave.d} className={wave.className} d={wave.d} />
      ))}
      <ellipse className={styles.foam} cx="560" cy="150" rx="70" ry="4" />
      <ellipse className={styles.foam} cx="960" cy="158" rx="90" ry="4" />
    </svg>
  );
}

/* ------------------------------ Component ------------------------------ */

export default function AdminNotifications({
  leadsCount,
  contactsCount,
  bookingsCount,
  ordersCount,
}: AdminNotificationsProps) {
  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [filter, setFilter] = useState(ALL);
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch("/api/admin/notifications");
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();
      const notifications = (data.notifications || []) as AdminNotificationItem[];
      setItems(notifications);
      setReadIds(new Set(notifications.filter((item) => item.read).map((item) => item.id)));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filter === ALL ? items : items.filter((i) => i.category === filter)),
    [items, filter]
  );

  const unreadCount = useMemo(
    () => items.filter((item) => !item.read && !readIds.has(item.id)).length,
    [items, readIds]
  );

  const totalPages = pageSize ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1;
  const start = pageSize ? (page - 1) * pageSize : 0;
  const paged = pageSize ? filtered.slice(start, start + pageSize) : filtered;

  const persistRead = async (ids: string[]) => {
    if (ids.length === 0) return;
    const response = await fetch("/api/admin/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (!response.ok) throw new Error("Unable to update notifications");
    window.dispatchEvent(new CustomEvent("admin-notifications-updated", { detail: { ids } }));
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel("admin-notifications");
      channel.postMessage({ ids });
      channel.close();
    }
  };

  const markRead = (id: string) => {
    setItems((current) => current.map((item) => item.id === id ? { ...item, read: true } : item));
    setReadIds((prev) => new Set(prev).add(id));
    void persistRead([id]).catch(() => load());
  };

  const markAllRead = () => {
    const allIds = items.map((item) => item.id);
    setItems((current) => current.map((item) => ({ ...item, read: true })));
    setReadIds(new Set(allIds));
    void persistRead(allIds).catch(() => load());
  };

  const selectFilter = (value: string) => {
    setFilter(value);
    setPage(1);
  };

  const summary = [
    { label: "bookings", value: bookingsCount },
    { label: "orders", value: ordersCount },
    { label: "enquiries", value: contactsCount },
    { label: "leads", value: leadsCount },
  ];

  return (
    <section className={styles.section} aria-labelledby="admin-notifications-heading">
      <SkyScene />

      <div className={styles.content}>
        <header className={styles.headerRow}>
          <div className={styles.titleWrap}>
            <span className={styles.iconBubble}>
              <Bell size={22} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className={styles.bubbleCount}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </span>
            <div>
              <h2 id="admin-notifications-heading" className={styles.heading}>
                All notifications
              </h2>
              <p className={styles.tagline}>
                {unreadCount > 0
                  ? `${unreadCount} waiting for your attention`
                  : "You’re all caught up"}
              </p>
            </div>
          </div>

          <div className={styles.actions}>
            <button
              type="button"
              onClick={markAllRead}
              disabled={unreadCount === 0}
              className={styles.btn}
            >
              <CheckCheck size={15} aria-hidden="true" />
              Mark all read
            </button>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className={styles.btn}
            >
              <RefreshCw
                size={15}
                className={loading ? styles.spin : undefined}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </header>

        <ul className={styles.summary}>
          {summary.map((s) => (
            <li key={s.label} className={styles.summaryPill}>
              <strong>{s.value}</strong> {s.label}
            </li>
          ))}
        </ul>

        <div className={styles.toolbar}>
          <div className={styles.chips} role="group" aria-label="Filter by category">
            {[ALL, ...CATEGORIES.map((c) => c.name)].map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => selectFilter(name)}
                aria-pressed={filter === name}
                className={`${styles.chip} ${filter === name ? styles.chipActive : ""}`}
              >
                {name === ALL ? "All" : name}
              </button>
            ))}
          </div>

          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className={styles.select}
            aria-label="Notifications per page"
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size ? `${size} per page` : "Show all"}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className={styles.state} role="status">
            <Loader2 size={22} className={styles.spin} aria-hidden="true" />
            Loading notifications
          </div>
        ) : error ? (
          <div className={styles.state} role="alert">
            Couldn’t load notifications.
            <button type="button" onClick={load} className={styles.btn}>
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className={styles.state}>
            <BellOff size={22} aria-hidden="true" />
            No notifications in this category.
          </div>
        ) : (
          <ul className={styles.list}>
            {paged.map((item) => {
              const isRead = item.read || readIds.has(item.id);
              const meta = CATEGORY_MAP.get(item.category);
              const Icon = meta?.Icon ?? Bell;
              return (
                <li
                  key={item.id}
                  className={`${styles.card} ${isRead ? styles.cardRead : ""}`}
                >
                  <span className={`${styles.cardIcon} ${meta?.tone ?? styles.toneLeaf}`}>
                    <Icon size={18} aria-hidden="true" />
                  </span>

                  <div className={styles.cardBody}>
                    <div className={styles.cardHead}>
                      <span className={styles.category}>{item.category}</span>
                      <strong className={styles.cardTitle}>{item.title}</strong>
                      {!isRead && <span className={styles.dot} aria-label="Unread" />}
                    </div>
                    <p className={styles.message}>{item.message}</p>
                    <time className={styles.time} dateTime={item.createdAt}>
                      {new Date(item.createdAt).toLocaleString()}
                    </time>
                  </div>

                  {!isRead && (
                    <button
                      type="button"
                      onClick={() => markRead(item.id)}
                      className={styles.btn}
                    >
                      <Check size={15} aria-hidden="true" />
                      Mark read
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {!loading && !error && pageSize > 0 && totalPages > 1 && (
          <nav className={styles.pager} aria-label="Notifications pages">
            <span className={styles.range}>
              Showing {start + 1}–{Math.min(start + pageSize, filtered.length)} of{" "}
              {filtered.length}
            </span>
            <div className={styles.pagerBtns}>
              <button
                type="button"
                className={styles.btn}
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft size={15} aria-hidden="true" />
                Previous
              </button>
              <span className={styles.pageLabel}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className={styles.btn}
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </div>
          </nav>
        )}
      </div>

      <GroundScene />
    </section>
  );
}