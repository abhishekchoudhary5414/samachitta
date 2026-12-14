"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminBookingRow {
  id: string;
  guestName: string;
  guestEmail: string;
  sessionName: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  meetingUrl?: string;
  status: string;
}

const TIME_SLOTS = [
  "09:00 AM",
  "10:30 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
  "05:30 PM",
];

export default function AdminBookings({
  bookings,
  onUpdateStatus,
}: {
  bookings: AdminBookingRow[];
  onUpdateStatus: (bookingId: string, status: string) => void;
}) {
  const [dates, setDates] = useState<Record<string, string>>({});
  const [times, setTimes] = useState<Record<string, string>>({});
  const [meetUrls, setMeetUrls] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  const handleSendScheduleMail = async (b: AdminBookingRow) => {
    const chosenDate = dates[b.id] || b.scheduledDate;
    const chosenTime = times[b.id] || b.scheduledTime;
    const res = await fetch("/api/admin/bookings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bookingId: b.id,
        status: "CONFIRMED",
        scheduledDate: chosenDate,
        scheduledTime: chosenTime,
        sendNotification: true,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.booking?.meetingUrl) {
        setMeetUrls((prev) => ({ ...prev, [b.id]: data.booking.meetingUrl }));
      }
      onUpdateStatus(b.id, "CONFIRMED");
      setNotice(`Confirmation email & Meet link sent to ${b.guestEmail}.`);
    }
  };

  return (
    <section className={styles.panel}>
      {notice && <p className={styles.statusMsg}>{notice}</p>}

      <DataTable
        title="Booking Management"
        filename="serena-bookings"
        data={bookings}
        columns={[
          {
            key: "client",
            header: "Client",
            exportValue: (b) => `${b.guestName} (${b.guestEmail})`,
            render: (b) => `${b.guestName} (${b.guestEmail})`,
          },
          {
            key: "session",
            header: "Session",
            exportValue: (b) => b.sessionName,
            render: (b) => b.sessionName,
          },
          {
            key: "date",
            header: "Date",
            exportValue: (b) => dates[b.id] || b.scheduledDate,
            render: (b) => (
              <input
                type="date"
                aria-label={`Date for ${b.guestName}`}
                value={dates[b.id] || b.scheduledDate}
                onChange={(e) =>
                  setDates((prev) => ({ ...prev, [b.id]: e.target.value }))
                }
                className={styles.smallBtn}
              />
            ),
          },
          {
            key: "time",
            header: "Assign Time",
            exportValue: (b) => times[b.id] || b.scheduledTime,
            render: (b) => {
              const current = times[b.id] ?? b.scheduledTime;
              const isCustom = !TIME_SLOTS.includes(current);
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
                  <select
                    aria-label={`Time for ${b.guestName}`}
                    value={isCustom ? "CUSTOM" : current}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTimes((prev) => ({
                        ...prev,
                        [b.id]: val === "CUSTOM" ? "" : val,
                      }));
                    }}
                    className={styles.smallBtn}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                    <option value="CUSTOM">Custom Time</option>
                  </select>
                  {isCustom && (
                    <input
                      type="text"
                      placeholder="e.g. 11:15 AM"
                      aria-label={`Custom time for ${b.guestName}`}
                      value={current}
                      onChange={(e) =>
                        setTimes((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                      className={styles.smallBtn}
                    />
                  )}
                </div>
              );
            },
          },
          {
            key: "meet",
            header: "Google Meet",
            exportValue: (b) => meetUrls[b.id] || b.meetingUrl || "",
            render: (b) => {
              const url = meetUrls[b.id] || b.meetingUrl;
              return url ? (
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className={styles.smallBtn}
                >
                  Join Meet
                </a>
              ) : (
                "—"
              );
            },
          },
          {
            key: "status",
            header: "Status",
            exportValue: (b) => b.status,
            render: (b) => b.status,
          },
          {
            key: "action",
            header: "Action",
            render: (b) => (
              <div className={styles.actionCell}>
                <button
                  type="button"
                  onClick={() => handleSendScheduleMail(b)}
                  className={styles.smallBtn}
                  title="Confirm & Send Email"
                >
                  <Mail size={13} aria-hidden="true" /> Send Mail
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(b.id, "CANCELLED")}
                  className={styles.smallBtn}
                >
                  Cancel
                </button>
              </div>
            ),
          },
        ]}
      />
    </section>
  );
}
