"use client";

import React, { useEffect, useState } from "react";
import AssignmentTurnedInOutlinedIcon from "@mui/icons-material/AssignmentTurnedInOutlined";
import styles from "./CoachAssignmentManagement.module.css";

interface AdminCoachRequest {
  id: string;
  requestType: "PREFERRED_COACH" | "RECOMMENDED_COACH";
  status: string;
  wellnessGoals: string;
  guidancePreferences: string;
  preferredLanguage: string;
  preferredSessionTiming: string | null;
  additionalMessage: string | null;
  adminResponse: string | null;
  createdAt: string;
  student: { id: string; name: string; email: string };
  requestedCoach: {
    id: string;
    user: { name: string };
  } | null;
  offeredCoach: {
    id: string;
    user: { name: string };
  } | null;
  course: { id: string; title: string } | null;
}

interface CoachOption {
  id: string;
  status: string;
  user: { name: string };
  availability: { maxStudents: number } | null;
  _count: { assignments: number };
}

export default function CoachAssignmentManagement() {
  const [requests, setRequests] = useState<AdminCoachRequest[]>([]);
  const [coaches, setCoaches] = useState<CoachOption[]>([]);
  const [overview, setOverview] = useState({
    totalRequests: 0,
    pendingRequests: 0,
    underReviewRequests: 0,
    approvedRequests: 0,
    rejectedRequests: 0,
    alternativeOffers: 0,
    activeAssignments: 0,
    studentsWithoutCoach: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedCoachByReq, setSelectedCoachByReq] = useState<
    Record<string, string>
  >({});
  const [responseByReq, setResponseByReq] = useState<Record<string, string>>(
    {}
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coach-requests");
      if (res.ok) {
        const data = await res.json();
        setRequests(data.requests || []);
        setCoaches(data.coaches || []);
        setOverview(data.overview || overview);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runAction = async (
    requestId: string,
    action: string,
    overrideCapacity = false
  ) => {
    setErrorMsg(null);
    if ((action === "assign_recommended" || action === "offer_alternative") && !selectedCoachByReq[requestId]) {
      setErrorMsg("Please select a Life Coach first.");
      return;
    }
    const res = await fetch("/api/admin/coach-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        requestId,
        action,
        coachId: selectedCoachByReq[requestId],
        adminResponse: responseByReq[requestId] || "",
        overrideCapacity,
        overrideReason: overrideCapacity ? "Admin capacity override" : undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      if (res.status === 409 && data.capacityExceeded && !overrideCapacity) {
        const confirmed = window.confirm("This coach is at maximum capacity. Assign anyway with an admin capacity override?");
        if (confirmed) {
          await runAction(requestId, action, true);
          return;
        }
      }
      setErrorMsg(data.error || "Action failed.");
      return;
    }
    await loadData();
  };

  const filtered = requests.filter(
    (r) => statusFilter === "ALL" || r.status === statusFilter
  );

  return (
    <section
      className={styles.section}
      aria-labelledby="coach-assignment-mgmt-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <AssignmentTurnedInOutlinedIcon className={styles.headerIcon} />
          <h2 id="coach-assignment-mgmt-heading" className={styles.heading}>
            Coach Assignment Management
          </h2>
        </div>

        <div className={styles.statsRow}>
          <span className={styles.statPill}>
            Total: <strong>{overview.totalRequests}</strong>
          </span>
          <span className={styles.statPill}>
            Pending: <strong>{overview.pendingRequests}</strong>
          </span>
          <span className={styles.statPill}>
            Approved: <strong>{overview.approvedRequests}</strong>
          </span>
          <span className={styles.statPill}>
            Alt Offers: <strong>{overview.alternativeOffers}</strong>
          </span>
        </div>
      </div>

      <div className={styles.filterRow}>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={styles.select}
        >
          <option value="ALL">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="UNDER_REVIEW">Under Review</option>
          <option value="ALTERNATIVE_OFFERED">Alternative Offered</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="DECLINED_BY_STUDENT">Declined by Student</option>
        </select>
      </div>

      {errorMsg && <p className={styles.errorBox}>{errorMsg}</p>}

      {loading ? (
        <p className={styles.muted}>Loading incoming coach requests...</p>
      ) : filtered.length === 0 ? (
        <p className={styles.muted}>No coach requests found.</p>
      ) : (
        <div className={styles.list}>
          {filtered.map((req) => (
            <div key={req.id} className={styles.card}>
              <div className={styles.cardTop}>
                <div>
                  <strong>{req.student.name}</strong> ({req.student.email})
                  <span className={styles.subText}>
                    {req.requestType === "PREFERRED_COACH"
                      ? `Preferred: ${req.requestedCoach?.user.name || "N/A"}`
                      : "Recommendation Requested"}
                    {req.course ? ` • Course: ${req.course.title}` : ""}
                  </span>
                </div>
                <span className={styles.badge}>
                  {req.status.replace(/_/g, " ")}
                </span>
              </div>

              <p className={styles.meta}>
                <strong>Goals:</strong> {req.wellnessGoals} •{" "}
                <strong>Guidance:</strong> {req.guidancePreferences} •{" "}
                <strong>Language:</strong> {req.preferredLanguage}
              </p>
              {req.additionalMessage && (
                <p className={styles.meta}>
                  <strong>Message:</strong> {req.additionalMessage}
                </p>
              )}

              {(req.status === "PENDING" ||
                req.status === "UNDER_REVIEW" ||
                req.status === "DECLINED_BY_STUDENT") && (
                <div className={styles.actionPanel}>
                  <select
                    value={selectedCoachByReq[req.id] || ""}
                    onChange={(e) =>
                      setSelectedCoachByReq({
                        ...selectedCoachByReq,
                        [req.id]: e.target.value,
                      })
                    }
                    className={styles.select}
                  >
                    <option value="">Select Coach (for Recommend/Alt)</option>
                    {coaches
                      .filter((c) => c.status === "ACTIVE")
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.user.name} ({c._count.assignments}/
                          {c.availability?.maxStudents ?? 15} students)
                        </option>
                      ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Admin response / explanation / rejection reason"
                    value={responseByReq[req.id] || ""}
                    onChange={(e) =>
                      setResponseByReq({
                        ...responseByReq,
                        [req.id]: e.target.value,
                      })
                    }
                    className={styles.input}
                  />
                  <div className={styles.btnRow}>
                    {req.requestType === "PREFERRED_COACH" && (
                      <button
                        type="button"
                        onClick={() => runAction(req.id, "approve_preferred")}
                        className={styles.primaryBtn}
                      >
                        Approve Preferred
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => runAction(req.id, "assign_recommended")}
                      className={styles.primaryBtn}
                    >
                      Assign Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction(req.id, "offer_alternative")}
                      className={styles.secondaryBtn}
                    >
                      Offer Alternative
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction(req.id, "under_review")}
                      className={styles.secondaryBtn}
                    >
                      Under Review
                    </button>
                    <button
                      type="button"
                      onClick={() => runAction(req.id, "reject")}
                      className={styles.rejectBtn}
                    >
                      Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
