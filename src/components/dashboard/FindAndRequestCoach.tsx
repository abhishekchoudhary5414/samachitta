"use client";

import React, { useEffect, useState } from "react";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import styles from "./FindAndRequestCoach.module.css";

interface CoachOption {
  id: string;
  designation: string;
  user: { name: string };
}

interface CourseOption {
  id: string;
  title: string;
}

interface RequestItem {
  id: string;
  requestType: "PREFERRED_COACH" | "RECOMMENDED_COACH";
  status: string;
  wellnessGoals: string;
  adminResponse: string | null;
  createdAt: string;
  requestedCoach: { id: string; user: { name: string } } | null;
  offeredCoach: { id: string; designation: string; user: { name: string } } | null;
  course: { id: string; title: string } | null;
}

export default function FindAndRequestCoach() {
  const [mode, setMode] = useState<"PREFERRED_COACH" | "RECOMMENDED_COACH">(
    "PREFERRED_COACH"
  );
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form fields
  const [requestedCoachId, setRequestedCoachId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [wellnessGoals, setWellnessGoals] = useState(
    "Meditation and Mindfulness"
  );
  const [guidancePreferences, setGuidancePreferences] = useState(
    "Structured meditation guidance"
  );
  const [preferredLanguage, setPreferredLanguage] = useState("English");
  const [preferredSessionTiming, setPreferredSessionTiming] =
    useState("Morning");
  const [additionalMessage, setAdditionalMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/customer/coach-requests");
      if (res.ok) {
        const data = await res.json();
        setCoaches(data.coaches || []);
        setCourses(data.courses || []);
        setRequests(data.requests || []);
        if (!requestedCoachId && data.coaches?.length > 0) {
          setRequestedCoachId(data.coaches[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch("/api/customer/coach-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType: mode,
          requestedCoachId:
            mode === "PREFERRED_COACH" ? requestedCoachId : null,
          courseId: courseId || null,
          wellnessGoals,
          guidancePreferences,
          preferredLanguage,
          preferredSessionTiming,
          additionalMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Unable to submit request.");
        setConfirming(false);
        return;
      }
      setConfirming(false);
      setAdditionalMessage("");
      setSuccessMsg(
        "Your Life Coach request has been submitted successfully. Our team will review your preferences and assign the most suitable Life Coach for your journey."
      );
      await loadData();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestAction = async (
    requestId: string,
    action: "cancel" | "accept_alternative" | "decline_alternative"
  ) => {
    await fetch("/api/customer/coach-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action }),
    });
    await loadData();
  };

  return (
    <div className={styles.stack}>
      <section className={styles.section} aria-labelledby="find-coach-heading">
        <div className={styles.headerRow}>
          <PsychologyOutlinedIcon className={styles.headerIcon} />
          <h2 id="find-coach-heading" className={styles.heading}>
            Find Your Life Coach
          </h2>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            onClick={() => {
              setMode("PREFERRED_COACH");
              setConfirming(false);
            }}
            className={`${styles.tabBtn} ${
              mode === "PREFERRED_COACH" ? styles.tabActive : ""
            }`}
          >
            Choose Your Preferred Coach
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("RECOMMENDED_COACH");
              setConfirming(false);
            }}
            className={`${styles.tabBtn} ${
              mode === "RECOMMENDED_COACH" ? styles.tabActive : ""
            }`}
          >
            Recommend a Coach for Me
          </button>
        </div>

        {successMsg && <div className={styles.successBox}>{successMsg}</div>}
        {errorMsg && <div className={styles.errorBox}>{errorMsg}</div>}

        {loading ? (
          <p className={styles.muted}>Loading options...</p>
        ) : confirming ? (
          <div className={styles.confirmBox}>
            <h3>Confirm Your Life Coach Request</h3>
            <p>
              <strong>Mode:</strong>{" "}
              {mode === "PREFERRED_COACH"
                ? "Preferred Coach"
                : "Recommend a Coach for Me"}
            </p>
            <p>
              <strong>Goal:</strong> {wellnessGoals}
            </p>
            <p>
              <strong>Guidance:</strong> {guidancePreferences}
            </p>
            <div className={styles.actionsRow}>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className={styles.secondaryBtn}
                disabled={submitting}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                className={styles.primaryBtn}
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Confirm & Submit Request"}
              </button>
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirming(true);
            }}
            className={styles.form}
          >
            {mode === "PREFERRED_COACH" && (
              <select
                value={requestedCoachId}
                onChange={(e) => setRequestedCoachId(e.target.value)}
                required
                className={styles.input}
              >
                <option value="">Select Life Coach</option>
                {coaches.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.user.name} ({c.designation})
                  </option>
                ))}
              </select>
            )}

            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className={styles.input}
            >
              <option value="">General Wellness Program (Optional Course)</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>

            <select
              value={wellnessGoals}
              onChange={(e) => setWellnessGoals(e.target.value)}
              className={styles.input}
            >
              <option value="Meditation and Mindfulness">
                Meditation and Mindfulness
              </option>
              <option value="Stress Management">Stress Management</option>
              <option value="Chakra Balancing">Chakra Balancing</option>
              <option value="Manifestation">Manifestation</option>
              <option value="Emotional Wellness">Emotional Wellness</option>
              <option value="Spiritual Growth">Spiritual Growth</option>
              <option value="Self-Awareness">Self-Awareness</option>
              <option value="Personal Development">Personal Development</option>
            </select>

            <select
              value={guidancePreferences}
              onChange={(e) => setGuidancePreferences(e.target.value)}
              className={styles.input}
            >
              <option value="Structured meditation guidance">
                Structured meditation guidance
              </option>
              <option value="Personal mentorship">Personal mentorship</option>
              <option value="Daily mindfulness practices">
                Daily mindfulness practices
              </option>
              <option value="Spiritual development">
                Spiritual development
              </option>
              <option value="Goal setting and manifestation">
                Goal setting and manifestation
              </option>
            </select>

            <div className={styles.twoCol}>
              <input
                type="text"
                placeholder="Preferred Language"
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value)}
                required
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Preferred Session Timing (e.g. Morning)"
                value={preferredSessionTiming}
                onChange={(e) => setPreferredSessionTiming(e.target.value)}
                className={styles.input}
              />
            </div>

            <textarea
              placeholder="Additional message or expectations (optional)"
              value={additionalMessage}
              onChange={(e) => setAdditionalMessage(e.target.value)}
              rows={2}
              className={styles.input}
            />

            <button type="submit" className={styles.primaryBtn}>
              Review &amp; Submit Request
            </button>
          </form>
        )}
      </section>

      {/* My Coach Requests */}
      <section className={styles.section} aria-labelledby="my-requests-heading">
        <h2 id="my-requests-heading" className={styles.heading}>
          My Coach Requests
        </h2>

        {requests.length === 0 ? (
          <p className={styles.muted}>
            You have not submitted any Life Coach requests yet.
          </p>
        ) : (
          <div className={styles.list}>
            {requests.map((r) => (
              <div key={r.id} className={styles.requestCard}>
                <div className={styles.requestTop}>
                  <span className={styles.badge}>
                    {r.status.replace(/_/g, " ")}
                  </span>
                  <span className={styles.reqId}>ID: {r.id.slice(0, 8)}</span>
                </div>
                <p className={styles.reqMeta}>
                  <strong>Type:</strong>{" "}
                  {r.requestType === "PREFERRED_COACH"
                    ? `Preferred Coach (${r.requestedCoach?.user.name || "N/A"})`
                    : "Recommended Coach"}
                  {r.course ? ` • Course: ${r.course.title}` : ""}
                </p>
                <p className={styles.reqMeta}>
                  <strong>Goal:</strong> {r.wellnessGoals}
                </p>
                {r.adminResponse && (
                  <p className={styles.adminNote}>
                    <strong>Admin Response:</strong> {r.adminResponse}
                  </p>
                )}

                {r.status === "ALTERNATIVE_OFFERED" && r.offeredCoach && (
                  <div className={styles.altOfferBox}>
                    <p>
                      Admin offered an alternative Life Coach:{" "}
                      <strong>{r.offeredCoach.user.name}</strong> (
                      {r.offeredCoach.designation})
                    </p>
                    <div className={styles.actionsRow}>
                      <button
                        type="button"
                        onClick={() =>
                          handleRequestAction(r.id, "accept_alternative")
                        }
                        className={styles.primaryBtn}
                      >
                        Accept Coach
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handleRequestAction(r.id, "decline_alternative")
                        }
                        className={styles.secondaryBtn}
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                )}

                {(r.status === "PENDING" || r.status === "UNDER_REVIEW") && (
                  <button
                    type="button"
                    onClick={() => handleRequestAction(r.id, "cancel")}
                    className={styles.cancelBtn}
                  >
                    Cancel Request
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
