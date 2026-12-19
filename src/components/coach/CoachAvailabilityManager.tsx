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
  isActive: boolean;
}

export default function CoachAvailabilityManager() {
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [slots, setSlots] = useState<Slot[]>(
    DAYS.map((_, idx) => ({
      dayOfWeek: idx,
      startTime: "09:00",
      endTime: "17:00",
      isActive: idx >= 1 && idx <= 5,
    }))
  );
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
              const found = data.weeklyAvailability.find(
                (w: Slot) => w.dayOfWeek === p.dayOfWeek
              );
              return found
                ? {
                    dayOfWeek: found.dayOfWeek,
                    startTime: found.startTime,
                    endTime: found.endTime,
                    isActive: found.isActive,
                  }
                : { ...p, isActive: false };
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
      const res = await fetch("/api/coach/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slots: slots.filter((s) => s.isActive) }),
      });
      setStatus(res.ok ? "Availability saved." : "Failed to save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <div>
          <h3>Weekly Availability</h3>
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
        {slots.map((slot, idx) => (
          <div key={slot.dayOfWeek} className={styles.row}>
            <label>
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
          </div>
        ))}
      </div>
    </section>
  );
}
