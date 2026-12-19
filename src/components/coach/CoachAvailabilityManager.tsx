"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import styles from "./CoachAvailabilityManager.module.css";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface Slot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  isActive: boolean;
}

export default function CoachAvailabilityManager() {
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [slots, setSlots] = useState<Slot[]>(
    DAYS.map((_, idx) => ({
      dayOfWeek: idx,
      startTime: "09:00",
      endTime: "17:00",
      breakStart: "",
      breakEnd: "",
      isActive: idx >= 1 && idx <= 5,
    }))
  );
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    fetch("/api/coach/availability")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        if (data.timezone) setTimezone(data.timezone);
        if (Array.isArray(data.weeklyAvailability) && data.weeklyAvailability.length > 0) {
          setSlots((prev) =>
            prev.map((p) => {
              const daySlots = data.weeklyAvailability
                .filter(
                  (w: Slot & { startLocal?: string; endLocal?: string }) =>
                    w.dayOfWeek === p.dayOfWeek
                )
                .sort((a: { startLocal?: string }, b: { startLocal?: string }) =>
                  (a.startLocal || "").localeCompare(b.startLocal || "")
                );
              if (daySlots.length === 0) {
                return { ...p, isActive: false };
              }
              const first = daySlots[0];
              const last = daySlots[daySlots.length - 1];
              return {
                dayOfWeek: p.dayOfWeek,
                startTime: first.startLocal || first.startTime || "09:00",
                endTime: last.endLocal || last.endTime || "17:00",
                breakStart: daySlots.length > 1 ? first.endLocal || "" : "",
                breakEnd: daySlots.length > 1 ? daySlots[1].startLocal || "" : "",
                isActive: first.isActive,
              };
            })
          );
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setStatus("");
    try {
      const expandedSlots = slots
        .filter((s) => s.isActive)
        .flatMap((s) => {
          if (s.breakStart && s.breakEnd && s.breakStart > s.startTime && s.breakEnd < s.endTime) {
            return [
              { dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.breakStart, isActive: true },
              { dayOfWeek: s.dayOfWeek, startTime: s.breakEnd, endTime: s.endTime, isActive: true },
            ];
          }
          return [{ dayOfWeek: s.dayOfWeek, startTime: s.startTime, endTime: s.endTime, isActive: true }];
        });
      const res = await fetch("/api/coach/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slots: expandedSlots,
          ...(leaveDate ? { unavailableDate: { date: leaveDate, reason: leaveReason } } : {}),
        }),
      });
      if (res.ok) {
        setLeaveDate("");
        setLeaveReason("");
      }
      setStatus(res.ok ? "Availability & break times saved." : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>Weekly Availability &amp; Break Times</h3>
          <p className={styles.tz}>Timezone: {timezone}</p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btnPrimary"
        >
          <Save size={15} aria-hidden="true" />
          {saving ? "Saving..." : "Save Availability"}
        </button>
      </div>

      {status && <p className={styles.tz}>{status}</p>}

      <div className={styles.grid}>
        <div className={styles.colHeaders}>
          <span>Day</span>
          <span>Work Start</span>
          <span>Work End</span>
          <span>Break Start</span>
          <span>Break End</span>
        </div>
        {slots.map((slot, idx) => (
          <div key={slot.dayOfWeek} className={styles.row}>
            <label className={styles.dayLabel}>
              <input
                type="checkbox"
                checked={slot.isActive}
                onChange={(e) =>
                  setSlots((prev) =>
                    prev.map((s, i) =>
                      i === idx ? { ...s, isActive: e.target.checked } : s
                    )
                  )
                }
              />{" "}
              {DAYS[slot.dayOfWeek]}
            </label>
            <input
              type="time"
              value={slot.startTime}
              disabled={!slot.isActive}
              onChange={(e) =>
                setSlots((prev) =>
                  prev.map((s, i) =>
                    i === idx ? { ...s, startTime: e.target.value } : s
                  )
                )
              }
              className={styles.input}
            />
            <input
              type="time"
              value={slot.endTime}
              disabled={!slot.isActive}
              onChange={(e) =>
                setSlots((prev) =>
                  prev.map((s, i) =>
                    i === idx ? { ...s, endTime: e.target.value } : s
                  )
                )
              }
              className={styles.input}
            />
            <input
              type="time"
              value={slot.breakStart}
              disabled={!slot.isActive}
              title="Break start (optional)"
              aria-label={`${DAYS[slot.dayOfWeek]} break start`}
              onChange={(e) =>
                setSlots((prev) =>
                  prev.map((s, i) =>
                    i === idx ? { ...s, breakStart: e.target.value } : s
                  )
                )
              }
              className={styles.input}
            />
            <input
              type="time"
              value={slot.breakEnd}
              disabled={!slot.isActive}
              title="Break end (optional)"
              aria-label={`${DAYS[slot.dayOfWeek]} break end`}
              onChange={(e) =>
                setSlots((prev) =>
                  prev.map((s, i) =>
                    i === idx ? { ...s, breakEnd: e.target.value } : s
                  )
                )
              }
              className={styles.input}
            />
          </div>
        ))}
      </div>

      <div className={styles.leaveBar}>
        <span className={styles.leaveTitle}>Add Leave / Unavailable Date:</span>
        <input
          type="date"
          value={leaveDate}
          onChange={(e) => setLeaveDate(e.target.value)}
          className={styles.input}
          style={{ width: "auto" }}
          aria-label="Leave date"
        />
        <input
          type="text"
          placeholder="Reason (optional)"
          value={leaveReason}
          onChange={(e) => setLeaveReason(e.target.value)}
          className={styles.input}
          style={{ flex: 1, minWidth: "180px" }}
        />
      </div>
    </section>
  );
}
