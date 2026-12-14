"use client";

import React, { useEffect, useState } from "react";
import VideoCallOutlinedIcon from "@mui/icons-material/VideoCallOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import styles from "./MySessionsMeetings.module.css";

interface CustomerSessionItem {
  bookingId: string;
  sessionName: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  durationMinutes: number;
  instructor: string;
  meetingStatus: string;
  googleMeetUrl: string | null;
  startTime: string;
}

function getCountdown(targetIso: string): string {
  const diff = new Date(targetIso).getTime() - Date.now();
  if (diff <= 0) return "Starting soon";
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  if (days > 0) return `In ${days}d ${hours}h`;
  if (hours > 0) return `In ${hours}h ${mins}m`;
  return `In ${mins}m`;
}

export default function MySessionsMeetings() {
  const [sessions, setSessions] = useState<CustomerSessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/customer/meetings")
      .then((res) => (res.ok ? res.json() : { sessions: [] }))
      .then((data) => {
        if (active) {
          setSessions(data.sessions || []);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCopy = (id: string, url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  return (
    <section
      className={styles.section}
      aria-labelledby="my-sessions-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <VideoCallOutlinedIcon className={styles.headerIcon} />
          <h2 id="my-sessions-heading" className={styles.heading}>
            My Sessions &amp; Meetings
          </h2>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading your sessions...</p>
      ) : sessions.length === 0 ? (
        <p className={styles.muted}>
          You have no booked personalized sessions yet.
        </p>
      ) : (
        <div className={styles.grid}>
          {sessions.map((s) => {
            const canJoin =
              Boolean(s.googleMeetUrl) &&
              (s.meetingStatus === "SCHEDULED" ||
                s.meetingStatus === "RESCHEDULED");

            return (
              <div key={s.bookingId} className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.statusBadge}>
                    {s.meetingStatus.replace(/_/g, " ")}
                  </span>
                  {canJoin && (
                    <span className={styles.countdown}>
                      <AccessTimeOutlinedIcon fontSize="inherit" />
                      <span>{getCountdown(s.startTime)}</span>
                    </span>
                  )}
                </div>

                <h3 className={styles.cardTitle}>{s.sessionName}</h3>
                <p className={styles.metaLine}>
                  Booking ID: <code>{s.bookingId.slice(0, 10)}</code>
                </p>
                <p className={styles.metaLine}>
                  {new Date(s.scheduledDate).toLocaleDateString()} •{" "}
                  {s.scheduledTime} ({s.timezone})
                </p>
                <p className={styles.metaLine}>
                  Duration: {s.durationMinutes} min • {s.instructor}
                </p>

                {canJoin && s.googleMeetUrl && (
                  <div className={styles.actions}>
                    <a
                      href={s.googleMeetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.joinBtn}
                    >
                      <span>Join Meeting</span>
                      <OpenInNewIcon fontSize="inherit" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(s.bookingId, s.googleMeetUrl!)}
                      className={styles.copyBtn}
                    >
                      <ContentCopyIcon fontSize="inherit" />
                      <span>
                        {copiedId === s.bookingId ? "Copied" : "Copy Link"}
                      </span>
                    </button>
                  </div>
                )}

                {s.meetingStatus === "CANCELLED" && (
                  <p className={styles.cancelledText}>
                    This session has been cancelled.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
