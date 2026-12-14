"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { ArrowRight, Bell, Check, CheckCheck } from "lucide-react";
import styles from "./CustomerNotifications.module.css";

export interface CustomerNotificationItem {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

const DEFAULT_NOTIFICATIONS: CustomerNotificationItem[] = [
  {
    id: "notif-1",
    title: "Welcome to Samachitta",
    message:
      "Explore our meditation & manifestation courses at your own pace.",
    date: "Today",
    read: false,
  },
];

function RippleArt({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 120"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      {[20, 38, 56].map((radius) => (
        <circle key={radius} cx="100" cy="60" r={radius} />
      ))}
      <circle cx="100" cy="60" r="74" strokeDasharray="1 7" />
      <path d="M2 82q24-12 49 0t49 0 49 0 49 0" />
    </svg>
  );
}

export default function CustomerNotifications({
  initialItems = DEFAULT_NOTIFICATIONS,
  onMarkRead,
}: {
  initialItems?: CustomerNotificationItem[];
  onMarkRead?: (id: string) => void;
}) {
  /* Tracking ids (not a copy of the list) lets new items from props appear */
  const [readIds, setReadIds] = useState<ReadonlySet<string>>(new Set());
  const items = initialItems.map((item) => ({
    ...item,
    read: item.read || readIds.has(item.id),
  }));
  const unread = items.filter((item) => !item.read).length;

  const markRead = (id: string, event: MouseEvent<HTMLButtonElement>) => {
    /* The button disappears, so keep keyboard focus on its card */
    event.currentTarget.closest("li")?.focus();
    setReadIds((current) => new Set(current).add(id));
    onMarkRead?.(id);
  };

  return (
    <section className={styles.panel} aria-labelledby="notifications-heading">
      <RippleArt className={styles.cornerArt} />

      <div className={styles.header}>
        <div>
          <h2 id="notifications-heading" className={styles.heading}>
            Your Notifications
          </h2>
          <p className={styles.lead}>
            Gentle updates to support your mindfulness and manifestation
            practice.
          </p>
        </div>
        {items.length > 0 && (
          <p className={styles.summary} role="status">
            {unread ? (
              <Bell size={15} aria-hidden="true" />
            ) : (
              <CheckCheck size={15} aria-hidden="true" />
            )}
            {unread ? `${unread} unread` : "All caught up"}
          </p>
        )}
      </div>

      {items.length === 0 ? (
        <div className={styles.empty}>
          <RippleArt className={styles.emptyArt} />
          <p className={styles.emptyTitle}>You have no notifications.</p>
          <p className={styles.message}>
            Enjoy the quiet, or find your next guided practice.
          </p>
          <Link href="/courses" className={`btnSecondary ${styles.button}`}>
            Explore Courses
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className={styles.list}>
          {items.map((item) => (
            <li
              key={item.id}
              className={`${styles.card} ${item.read ? "" : styles.unread}`}
              tabIndex={-1}
            >
              <span className={styles.icon}>
                <Bell size={18} aria-hidden="true" />
              </span>
              <div className={styles.body}>
                <h3 className={styles.title}>{item.title}</h3>
                <p className={styles.message}>{item.message}</p>
                <span className={styles.date}>{item.date}</span>
              </div>
              {!item.read && (
                <button
                  type="button"
                  onClick={(event) => markRead(item.id, event)}
                  className={`btnSecondary ${styles.button} ${styles.markButton}`}
                  aria-label={`Mark Read: ${item.title}`}
                >
                  <Check size={15} aria-hidden="true" />
                  Mark Read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}