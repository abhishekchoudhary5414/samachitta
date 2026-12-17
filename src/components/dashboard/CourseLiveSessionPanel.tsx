"use client";

import React, { useEffect, useState } from "react";
import VideoCallOutlinedIcon from "@mui/icons-material/VideoCallOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import CalendarTodayOutlinedIcon from "@mui/icons-material/CalendarTodayOutlined";
import styles from "./CourseLiveSessionPanel.module.css";

interface CourseBookingInfo {
  bookingId: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number;
  meetingStatus: string;
  googleMeetUrl: string | null;
}

interface CoachOption {
  id: string;
  designation: string;
  user: { name: string };
}

export default function CourseLiveSessionPanel({
  courseSlug,
  lessonTitle,
}: {
  courseSlug: string;
  lessonTitle: string;
}) {
  const [booking, setBooking] = useState<CourseBookingInfo | null>(null);
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [selectedCoachId, setSelectedCoachId] = useState("");
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [emptySlots, setEmptySlots] = useState<string[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const loadSlotData = async (dateStr: string, coachIdStr: string) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/customer/courses/${courseSlug}/slot?date=${encodeURIComponent(
          dateStr
        )}&coachId=${encodeURIComponent(coachIdStr)}`
      );
      if (res.ok) {
        const data = await res.json();
        setBooking(data.booking || null);
        setCoaches(data.coaches || []);
        if (!coachIdStr && data.selectedCoachId) {
          setSelectedCoachId(data.selectedCoachId);
        }
        setEmptySlots(data.emptySlots || []);
        if (data.emptySlots?.length > 0) {
          setSelectedTime(data.emptySlots[0]);
        } else {
          setSelectedTime("");
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSlotData(selectedDate, selectedCoachId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseSlug, selectedDate, selectedCoachId]);

  const handleBookOrChangeSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTime) return;
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/customer/courses/${courseSlug}/slot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          time: selectedTime,
          coachId: selectedCoachId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || "Unable to update slot.");
      } else {
        setMessage("Live session slot updated with Google Meet!");
        await loadSlotData(selectedDate, selectedCoachId);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <VideoCallOutlinedIcon className={styles.icon} />
        <div>
          <span className={styles.eyebrow}>Live Guided Session</span>
          <h2 className={styles.title}>{lessonTitle}</h2>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading live session details...</p>
      ) : booking ? (
        <div className={styles.sessionBox}>
          <div className={styles.sessionMeta}>
            <span className={styles.badge}>
              {booking.meetingStatus.replace(/_/g, " ")}
            </span>
            <span>
              <CalendarTodayOutlinedIcon fontSize="inherit" />{" "}
              {new Date(booking.scheduledDate).toLocaleDateString()} at{" "}
              <strong>{booking.scheduledTime}</strong> ({booking.durationMinutes}{" "}
              min)
            </span>
          </div>

          {booking.googleMeetUrl && (
            <a
              href={booking.googleMeetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.joinBtn}
            >
              <span>Join Google Meet</span>
              <OpenInNewIcon fontSize="inherit" />
            </a>
          )}
        </div>
      ) : (
        <p className={styles.muted}>
          No live session scheduled yet. Choose an available empty slot below.
        </p>
      )}

      <form onSubmit={handleBookOrChangeSlot} className={styles.slotForm}>
        <h3 className={styles.formTitle}>
          {booking ? "Change to Another Empty Slot" : "Select an Empty Slot"}
        </h3>
        <div className={styles.controls}>
          {coaches.length > 0 && (
            <select
              value={selectedCoachId}
              onChange={(e) => setSelectedCoachId(e.target.value)}
              className={styles.input}
              aria-label="Select Life Coach"
            >
              {coaches.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.user.name} ({c.designation})
                </option>
              ))}
            </select>
          )}
          <input
            type="date"
            value={selectedDate}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setSelectedDate(e.target.value)}
            className={styles.input}
            required
          />
          <select
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className={styles.input}
            required
          >
            {emptySlots.length === 0 ? (
              <option value="">No empty slots on this date</option>
            ) : (
              emptySlots.map((slot) => (
                <option key={slot} value={slot}>
                  {slot} (Available)
                </option>
              ))
            )}
          </select>
          <button
            type="submit"
            disabled={saving || !selectedTime}
            className={styles.submitBtn}
          >
            {saving
              ? "Saving..."
              : booking
              ? "Change Slot"
              : "Book Empty Slot"}
          </button>
        </div>
        {message && <p className={styles.message}>{message}</p>}
      </form>
    </div>
  );
}
