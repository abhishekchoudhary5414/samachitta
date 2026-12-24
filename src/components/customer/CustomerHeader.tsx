"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCheck, Flower2 } from "lucide-react";
import type { CustomerTab } from "./CustomerSidebar";
import styles from "./CustomerHeader.module.css";

export interface CustomerNotification {
  id: string;
  title: string;
  message?: string;
  time?: string;
  href?: string;
  read?: boolean;
}

function NotificationMenu({
  notifications = [],
  onRead,
  onMarkAllRead,
}: {
  notifications?: CustomerNotification[];
  onRead?: (id: string) => void;
  onMarkAllRead?: () => void;
}) {
  const [open, setOpen] = useState(false);
  /* Updates the UI at once; persist through onRead / onMarkAllRead */
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const isUnread = (item: CustomerNotification) =>
    !item.read && !readIds.has(item.id);
  const unread = notifications.filter(isUnread).length;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const markRead = (id: string) => {
    setReadIds((current) => new Set(current).add(id));
    onRead?.(id);
  };

  const markAllRead = () => {
    setReadIds(new Set(notifications.map((item) => item.id)));
    onMarkAllRead?.();
  };

  return (
    <div
      ref={rootRef}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        aria-controls={panelId}
      >
        <Bell
          size={20}
          className={unread ? styles.ringing : styles.icon}
          aria-hidden="true"
        />
        {unread > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <section
        id={panelId}
        className={styles.panel}
        aria-label="Notifications"
        hidden={!open}
      >
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Notifications</h2>
          {unread > 0 && (
            <button type="button" className={styles.markAll} onClick={markAllRead}>
              <CheckCheck size={15} aria-hidden="true" />
              Mark all read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyArt}>
              <Flower2 size={28} aria-hidden="true" />
            </span>
            <p className={styles.emptyTitle}>All is calm</p>
            <p className={styles.emptyText}>
              Course and booking updates will appear here.
            </p>
          </div>
        ) : (
          <ul className={styles.list}>
            {notifications.map((item) => {
              const className = `${styles.item} ${isUnread(item) ? styles.unread : ""
                }`;
              const content = (
                <>
                  <span className={styles.itemTitle}>{item.title}</span>
                  {item.message && <span>{item.message}</span>}
                  {item.time && <span className={styles.time}>{item.time}</span>}
                </>
              );

              return (
                <li key={item.id}>
                  {item.href ? (
                    <Link
                      href={item.href}
                      className={className}
                      onClick={() => {
                        markRead(item.id);
                        setOpen(false);
                      }}
                    >
                      {content}
                    </Link>
                  ) : (
                    <button
                      type="button"
                      className={className}
                      onClick={() => markRead(item.id)}
                    >
                      {content}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

const TAB_CONTENT: Record<CustomerTab, { title: string; intro: string }> = {
  overview: {
    title: "Dashboard",
    intro: "Take a breath. Your mindfulness journey continues here.",
  },
  courses: {
    title: "My Courses",
    intro: "Build a daily meditation and manifestation practice.",
  },
  assessments: {
    title: "Wellness Checkup",
    intro: "View your assessment scores, download PDFs, or take a new checkup.",
  },
  my_collection: {
    title: "My Collection",
    intro: "Your saved blogs and free resources.",
  },
  bookings: {
    title: "My Bookings",
    intro: "Protect this time for calm and personal growth.",
  },
  coaches: {
    title: "Life Coaches",
    intro: "Connect with your assigned coaches or explore all coaches.",
  },
  orders: {
    title: "My Orders",
    intro: "Every investment in yourself, in one place.",
  },
  messages: {
    title: "Messages",
    intro: "Connect privately with your assigned coach.",
  },
  notifications: {
    title: "Notifications",
    intro: "Stay updated on your courses, sessions, and milestones.",
  },
  profile: {
    title: "My Profile",
    intro: "Keep your details current as you grow.",
  },
};

export default function CustomerHeader({
  activeTab,
  userName,
  notifications,
  onNotificationRead,
  onMarkAllRead,
}: {
  activeTab: CustomerTab;
  userName: string;
  notifications?: CustomerNotification[];
  onNotificationRead?: (id: string) => void;
  onMarkAllRead?: () => void;
}) {
  const { title, intro } = TAB_CONTENT[activeTab];

  return (
    <header className={styles.header}>
      <svg
        className={styles.art}
        viewBox="0 0 400 100"
        preserveAspectRatio="xMaxYMid slice"
        fill="none"
        stroke="currentColor"
        aria-hidden="true"
        focusable="false"
      >
        {[28, 46, 64, 82].map((radius) => (
          <circle key={radius} cx="300" cy="100" r={radius} />
        ))}
        <path d="M0 80c60-40 110 20 180-6s120-50 220-20" />
        <path d="M0 92c70-30 120 14 190-8s130-36 210-10" />
      </svg>

      <div key={activeTab} className={styles.heading}>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.subtext}>
          <strong className={styles.greeting}>Welcome back, {userName}.</strong>{" "}
          {intro}
        </p>
      </div>

      <Link href="/courses" className={`btnSecondary ${styles.cta}`}>
        Browse Courses
        <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
      </Link>

      <div className={styles.bell}>
        <NotificationMenu
          notifications={notifications}
          onRead={onNotificationRead}
          onMarkAllRead={onMarkAllRead}
        />
      </div>
    </header>
  );
}