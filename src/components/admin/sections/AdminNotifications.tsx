"use client";

import { useState } from "react";
import { Bell, Check } from "lucide-react";
import styles from "./AdminSection.module.css";

export interface AdminNotificationItem {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
}

export default function AdminNotifications({
  leadsCount,
  contactsCount,
  bookingsCount,
  ordersCount,
}: {
  leadsCount: number;
  contactsCount: number;
  bookingsCount: number;
  ordersCount: number;
}) {
  const [readIds, setReadIds] = useState<string[]>([]);

  const items: AdminNotificationItem[] = [
    {
      id: "notif-bookings",
      title: "Session Bookings",
      message: `You have ${bookingsCount} total session booking(s) recorded.`,
      date: "Latest",
      read: readIds.includes("notif-bookings"),
    },
    {
      id: "notif-orders",
      title: "Course Orders",
      message: `You have ${ordersCount} total course order(s) recorded.`,
      date: "Latest",
      read: readIds.includes("notif-orders"),
    },
    {
      id: "notif-leads",
      title: "Lead Magnet Submissions",
      message: `You have ${leadsCount} lead magnet submission(s).`,
      date: "Latest",
      read: readIds.includes("notif-leads"),
    },
    {
      id: "notif-contacts",
      title: "Contact Inquiries",
      message: `You have ${contactsCount} contact inquiry message(s).`,
      date: "Latest",
      read: readIds.includes("notif-contacts"),
    },
  ];

  return (
    <section className={styles.panel}>
      <h2>Notifications</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
        {items.map((n) => (
          <div
            key={n.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "1rem",
              padding: "1rem 1.25rem",
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              backgroundColor: n.read ? "var(--background)" : "var(--light-bg)",
            }}
          >
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
              <Bell size={18} style={{ color: "var(--primary)", marginTop: "2px" }} aria-hidden="true" />
              <div>
                <strong style={{ display: "block", fontSize: "0.95rem" }}>{n.title}</strong>
                <p style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>{n.message}</p>
              </div>
            </div>
            {!n.read && (
              <button
                type="button"
                onClick={() => setReadIds((prev) => [...prev, n.id])}
                className={styles.smallBtn}
              >
                <Check size={14} aria-hidden="true" /> Mark Read
              </button>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
