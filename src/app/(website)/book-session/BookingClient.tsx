"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Calendar, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { formatUsd } from "@/lib/payment";
import styles from "./bookSession.module.css";

interface SessionTypeItem {
  id: string;
  name: string;
  description: string;
  durationMinutes: number;
  priceUsd: number;
}

const US_TIMEZONES = [
  { value: "America/New_York", label: "Eastern Time (ET)" },
  { value: "America/Chicago", label: "Central Time (CT)" },
  { value: "America/Denver", label: "Mountain Time (MT)" },
  { value: "America/Los_Angeles", label: "Pacific Time (PT)" },
];

const TIME_SLOTS = [
  "09:00 AM",
  "10:30 AM",
  "01:00 PM",
  "02:30 PM",
  "04:00 PM",
  "05:30 PM",
];

export default function BookingClient({
  sessionTypes,
  defaultName,
  defaultEmail,
}: {
  sessionTypes: SessionTypeItem[];
  defaultName: string;
  defaultEmail: string;
}) {
  const [sessionTypeId, setSessionTypeId] = useState(sessionTypes[0]?.id || "");
  const [scheduledDate, setScheduledDate] = useState("");
  const [minDate, setMinDate] = useState("");
  const [scheduledTime, setScheduledTime] = useState(TIME_SLOTS[0]);
  const [timezone, setTimezone] = useState(US_TIMEZONES[0].value);
  const [guestName, setGuestName] = useState(defaultName);
  const [guestEmail, setGuestEmail] = useState(defaultEmail);
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  // Set after mount so server and browser dates can't mismatch
  useEffect(() => {
    setMinDate(new Date().toLocaleDateString("en-CA"));
  }, []);

  const session = sessionTypes.find((st) => st.id === sessionTypeId);
  const zoneLabel = US_TIMEZONES.find((tz) => tz.value === timezone)?.label;
  const dateLabel = scheduledDate
    ? new Date(`${scheduledDate}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionTypeId,
          guestName,
          guestEmail,
          scheduledDate,
          scheduledTime,
          timezone,
          notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Unable to complete booking.");
        return;
      }
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMsg("Something went wrong. Please try again.");
    }
  };

  return (
    <>
      <section className={styles.hero} aria-labelledby="booking-title">
        <svg className={styles.heroArt} viewBox="0 0 800 240" aria-hidden="true" focusable="false">
          <path d="M330 240a70 70 0 0 1 140 0M280 240a120 120 0 0 1 240 0M210 240a190 190 0 0 1 380 0M0 200Q200 120 400 200T800 200" />
        </svg>
        <div className="container">
          <span className="sectionEyebrow">1-on-1 Coaching</span>
          <h1 id="booking-title" className={styles.title}>
            Book a 1-on-1 Meditation and Manifestation Session
          </h1>
          <p className={styles.subtitle}>
            Get private online guidance shaped around your goals. Choose a
            session, then pick a date and time in your US time zone.
          </p>
        </div>
      </section>

      <section className="section">
        <div className={`container ${styles.grid}`}>
          <fieldset className={styles.fieldset}>
            <legend className={styles.heading}>Choose Your Session</legend>
            <div className={styles.typeList}>
              {sessionTypes.map((st) => (
                <label key={st.id} className={styles.typeCard}>
                  <input
                    type="radio"
                    name="sessionType"
                    className={styles.radio}
                    checked={sessionTypeId === st.id}
                    onChange={() => setSessionTypeId(st.id)}
                    disabled={status === "loading" || status === "success"}
                  />
                  <span className={styles.typeTop}>
                    <strong className={styles.typeName}>{st.name}</strong>
                    <span className={styles.price}>{formatUsd(st.priceUsd)}</span>
                  </span>
                  <span className={styles.typeDesc}>{st.description}</span>
                  <span className={styles.typeDur}>
                    <Clock size={15} aria-hidden="true" />
                    {st.durationMinutes} minutes
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.formCol}>
            {status === "success" ? (
              <div
                className={styles.successBox}
                tabIndex={-1}
                ref={(node) => node?.focus()}
              >
                <CheckCircle2 size={56} className={styles.successIcon} aria-hidden="true" />
                <h2 className={styles.heading}>Booking Request Received</h2>
                <p>
                  Thank you, {guestName}. Your request
                  {session ? ` for ${session.name}` : ""} on{" "}
                  <strong>{dateLabel}</strong> at <strong>{scheduledTime}</strong>,{" "}
                  {zoneLabel}, has been recorded. You will receive a
                  confirmation email shortly.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className={styles.form}>
                <h2 className={styles.heading}>Session Details</h2>

                <div className={styles.row2}>
                  <div className={styles.field}>
                    <label htmlFor="date">
                      <Calendar size={15} aria-hidden="true" /> Preferred Date
                    </label>
                    <input
                      id="date"
                      type="date"
                      required
                      min={minDate}
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="timezone">Your US Time Zone</label>
                    <select
                      id="timezone"
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                    >
                      {US_TIMEZONES.map((tz) => (
                        <option key={tz.value} value={tz.value}>
                          {tz.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <fieldset className={styles.fieldset}>
                  <legend className={styles.legend}>Preferred Time</legend>
                  <div className={styles.slots}>
                    {TIME_SLOTS.map((slot) => (
                      <label key={slot} className={styles.slot}>
                        <input
                          type="radio"
                          name="time"
                          className={styles.radio}
                          checked={scheduledTime === slot}
                          onChange={() => setScheduledTime(slot)}
                        />
                        {slot}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className={styles.row2}>
                  <div className={styles.field}>
                    <label htmlFor="name">Full Name</label>
                    <input
                      id="name"
                      type="text"
                      autoComplete="name"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Your full name"
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="email">Email Address</label>
                    <input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="notes">Intention or Message (Optional)</label>
                  <textarea
                    id="notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share what you would like to focus on..."
                  />
                </div>

                {session && (
                  <p className={styles.summary}>
                    <span>
                      {session.name}, {session.durationMinutes} minutes
                    </span>
                    <strong>{formatUsd(session.priceUsd)}</strong>
                  </p>
                )}

                {status === "error" && (
                  <p className={styles.errorMsg} role="alert">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={status === "loading" || !sessionTypeId}
                  className={`btnPrimary ${styles.submit}`}
                >
                  {status === "loading" && (
                    <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
                  )}
                  {status === "loading" ? "Confirming..." : "Confirm Booking"}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}