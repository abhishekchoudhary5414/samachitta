"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import PsychologyOutlinedIcon from "@mui/icons-material/PsychologyOutlined";
import AddIcon from "@mui/icons-material/Add";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import ToggleOnIcon from "@mui/icons-material/ToggleOn";
import ToggleOffIcon from "@mui/icons-material/ToggleOff";
import styles from "./AssessmentManagement.module.css";

interface AdminQuestion {
  id: string;
  questionText: string;
  questionOrder: number;
  category: string;
  isActive: boolean;
}

interface AnswerOptionItem {
  label: string;
  score: number;
}

interface AdminAssessment {
  id: string;
  title: string;
  slug: string;
  description: string;
  totalQuestions: number;
  minimumScore: number;
  maximumScore: number;
  isActive: boolean;
  answerOptions?: AnswerOptionItem[];
  questions: AdminQuestion[];
  _count: { attempts: number };
}

interface RecentAttemptRow {
  id: string;
  userName: string;
  userEmail: string | null;
  userPhone: string | null;
  assessmentTitle: string;
  assessmentSlug: string;
  totalScore: number;
  maximumScore: number;
  resultCategory: string;
  completedAt: string;
}

export default function AssessmentManagement() {
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [recentAttempts, setRecentAttempts] = useState<RecentAttemptRow[]>([]);
  const [stats, setStats] = useState({ totalAttempts: 0, averageScore: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // New assessment form
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDesc, setNewDesc] = useState("");

  // New question form
  const [qText, setQText] = useState("");
  const [qCategory, setQCategory] = useState("");

  // Edit question state
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [editQText, setEditQText] = useState("");
  const [editQCategory, setEditQCategory] = useState("");

  // Edit answer options state
  const [optionsDraft, setOptionsDraft] = useState<AnswerOptionItem[]>([]);
  const [savingOptions, setSavingOptions] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/assessments");
      if (res.ok) {
        const data = await res.json();
        setAssessments(data.assessments || []);
        setRecentAttempts(data.recentAttempts || []);
        setStats(data.stats || { totalAttempts: 0, averageScore: 0 });
        if (!selectedId && data.assessments?.length > 0) {
          setSelectedId(data.assessments[0].id);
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

  const selected = assessments.find((a) => a.id === selectedId) || null;

  useEffect(() => {
    if (selected?.answerOptions && Array.isArray(selected.answerOptions)) {
      setOptionsDraft(selected.answerOptions);
    } else {
      setOptionsDraft([
        { label: "Very Bad", score: 1 },
        { label: "Bad", score: 2 },
        { label: "Good", score: 3 },
        { label: "Very Good", score: 4 },
      ]);
    }
  }, [selected]);

  const handleSaveQuestionEdit = async (questionId: string) => {
    if (!selected) return;
    const res = await fetch(
      `/api/admin/assessments/${selected.id}/questions/${questionId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionText: editQText,
          category: editQCategory,
        }),
      }
    );
    if (res.ok) {
      setEditingQId(null);
      await loadData();
    }
  };

  const handleSaveOptions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingOptions(true);
    try {
      await fetch(`/api/admin/assessments/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answerOptions: optionsDraft }),
      });
      await loadData();
    } finally {
      setSavingOptions(false);
    }
  };

  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/admin/assessments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: newTitle,
        slug: newSlug,
        description: newDesc,
        isActive: true,
      }),
    });
    if (res.ok) {
      setNewTitle("");
      setNewSlug("");
      setNewDesc("");
      await loadData();
    }
  };

  const handleToggleActive = async (assessment: AdminAssessment) => {
    await fetch(`/api/admin/assessments/${assessment.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !assessment.isActive }),
    });
    await loadData();
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const res = await fetch(`/api/admin/assessments/${selected.id}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        questionText: qText,
        category: qCategory,
        questionOrder: selected.questions.length + 1,
        isActive: true,
      }),
    });
    if (res.ok) {
      setQText("");
      setQCategory("");
      await loadData();
    }
  };

  const handleDeleteQuestion = async (questionId: string) => {
    if (!selected) return;
    await fetch(
      `/api/admin/assessments/${selected.id}/questions/${questionId}`,
      { method: "DELETE" }
    );
    await loadData();
  };

  const handleMoveQuestion = async (index: number, direction: -1 | 1) => {
    if (!selected) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= selected.questions.length) return;

    const reordered = [...selected.questions];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);

    await fetch(`/api/admin/assessments/${selected.id}/questions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderedIds: reordered.map((q) => q.id) }),
    });
    await loadData();
  };

  return (
    <section
      className={styles.section}
      aria-labelledby="admin-assessments-heading"
    >
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <PsychologyOutlinedIcon className={styles.headerIcon} />
          <h2 id="admin-assessments-heading" className={styles.heading}>
            Assessment Management
          </h2>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statPill}>
            Total Attempts: <strong>{stats.totalAttempts}</strong>
          </div>
          <div className={styles.statPill}>
            Avg Score: <strong>{stats.averageScore}</strong>
          </div>
        </div>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading assessments...</p>
      ) : (
        <>
        <div className={styles.grid}>
          {/* Left: Assessments List & Create */}
          <div className={styles.panel}>
            <h3 className={styles.panelTitle}>Assessments</h3>
            <div className={styles.list}>
              {assessments.map((a) => (
                <div
                  key={a.id}
                  className={`${styles.item} ${
                    selectedId === a.id ? styles.itemActive : ""
                  }`}
                >
                  <button
                    type="button"
                    className={styles.itemSelectBtn}
                    onClick={() => setSelectedId(a.id)}
                  >
                    <span className={styles.itemTitle}>{a.title}</span>
                    <span className={styles.itemMeta}>
                      {a.questions.length} questions • {a._count.attempts} attempts
                    </span>
                  </button>
                  <button
                    type="button"
                    className={styles.toggleBtn}
                    onClick={() => handleToggleActive(a)}
                    aria-label={a.isActive ? "Deactivate" : "Activate"}
                  >
                    {a.isActive ? (
                      <ToggleOnIcon className={styles.toggleOn} />
                    ) : (
                      <ToggleOffIcon className={styles.toggleOff} />
                    )}
                  </button>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleCreateAssessment}
              className={styles.createForm}
            >
              <h4 className={styles.formTitle}>Create New Assessment</h4>
              <input
                type="text"
                placeholder="Title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className={styles.input}
              />
              <input
                type="text"
                placeholder="Slug (e.g. stress-check)"
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                required
                className={styles.input}
              />
              <textarea
                placeholder="Description"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                required
                rows={2}
                className={styles.input}
              />
              <button type="submit" className={styles.primaryBtn}>
                <AddIcon className={styles.btnIcon} />
                <span>Create Assessment</span>
              </button>
            </form>
          </div>

          {/* Right: Question Management */}
          <div className={styles.panel}>
            {selected ? (
              <>
                <h3 className={styles.panelTitle}>
                  Questions: {selected.title}
                </h3>
                <div className={styles.qList}>
                  {selected.questions.map((q, idx) => (
                    <div key={q.id} className={styles.qItem}>
                      {editingQId === q.id ? (
                        <div className={styles.qInfo}>
                          <input
                            type="text"
                            value={editQCategory}
                            onChange={(e) => setEditQCategory(e.target.value)}
                            className={styles.input}
                            placeholder="Category"
                          />
                          <input
                            type="text"
                            value={editQText}
                            onChange={(e) => setEditQText(e.target.value)}
                            className={styles.input}
                            placeholder="Question text"
                          />
                          <div className={styles.qActions}>
                            <button
                              type="button"
                              onClick={() => handleSaveQuestionEdit(q.id)}
                              className={styles.primaryBtn}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingQId(null)}
                              className={styles.iconBtn}
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className={styles.qInfo}>
                            <span className={styles.qOrder}>
                              #{q.questionOrder} • {q.category}
                            </span>
                            <p className={styles.qText}>{q.questionText}</p>
                          </div>
                          <div className={styles.qActions}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQId(q.id);
                                setEditQCategory(q.category);
                                setEditQText(q.questionText);
                              }}
                              className={styles.iconBtn}
                              aria-label="Edit question"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveQuestion(idx, -1)}
                              disabled={idx === 0}
                              className={styles.iconBtn}
                              aria-label="Move up"
                            >
                              <ArrowUpwardIcon fontSize="small" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveQuestion(idx, 1)}
                              disabled={idx === selected.questions.length - 1}
                              className={styles.iconBtn}
                              aria-label="Move down"
                            >
                              <ArrowDownwardIcon fontSize="small" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteQuestion(q.id)}
                              className={styles.deleteBtn}
                              aria-label="Delete question"
                            >
                              <DeleteOutlineIcon fontSize="small" />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddQuestion}
                  className={styles.createForm}
                >
                  <h4 className={styles.formTitle}>Add Question</h4>
                  <input
                    type="text"
                    placeholder="Category (e.g. Sleep Quality)"
                    value={qCategory}
                    onChange={(e) => setQCategory(e.target.value)}
                    required
                    className={styles.input}
                  />
                  <input
                    type="text"
                    placeholder="Question text"
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    required
                    className={styles.input}
                  />
                  <button type="submit" className={styles.primaryBtn}>
                    <AddIcon className={styles.btnIcon} />
                    <span>Add Question</span>
                  </button>
                </form>

                {/* Answer Options & Scores */}
                <form
                  onSubmit={handleSaveOptions}
                  className={styles.createForm}
                >
                  <h4 className={styles.formTitle}>
                    Answer Options &amp; Score Values
                  </h4>
                  {optionsDraft.map((opt, i) => (
                    <div key={i} className={styles.qActions}>
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const next = [...optionsDraft];
                          next[i] = { ...next[i], label: e.target.value };
                          setOptionsDraft(next);
                        }}
                        className={styles.input}
                        placeholder="Option label"
                        required
                      />
                      <input
                        type="number"
                        value={opt.score}
                        onChange={(e) => {
                          const next = [...optionsDraft];
                          next[i] = {
                            ...next[i],
                            score: Number(e.target.value),
                          };
                          setOptionsDraft(next);
                        }}
                        className={styles.input}
                        placeholder="Score"
                        required
                      />
                    </div>
                  ))}
                  <button
                    type="submit"
                    className={styles.primaryBtn}
                    disabled={savingOptions}
                  >
                    <span>
                      {savingOptions ? "Saving Options..." : "Save Options"}
                    </span>
                  </button>
                </form>
              </>
            ) : (
              <p className={styles.muted}>Select an assessment to manage.</p>
            )}
          </div>
        </div>

        {/* Assessment Test Scores Table */}
        <div className={styles.scoresSection}>
          <h3 className={styles.panelTitle}>Assessment Test Scores</h3>
          {recentAttempts.length === 0 ? (
            <p className={styles.muted}>No assessment attempts recorded yet.</p>
          ) : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Participant</th>
                    <th>Assessment</th>
                    <th>Score</th>
                    <th>Category</th>
                    <th>Completed</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {recentAttempts.map((attempt) => (
                    <tr key={attempt.id}>
                      <td>
                        <span className={styles.participantName}>
                          {attempt.userName}
                        </span>
                        {attempt.userEmail && (
                          <span className={styles.participantEmail}>
                            {attempt.userEmail}
                          </span>
                        )}
                        {attempt.userPhone && (
                          <span className={styles.participantEmail}>
                            {attempt.userPhone}
                          </span>
                        )}
                      </td>
                      <td>{attempt.assessmentTitle}</td>
                      <td>
                        <strong>
                          {attempt.totalScore} / {attempt.maximumScore}
                        </strong>
                      </td>
                      <td>
                        <span className={styles.categoryBadge}>
                          {attempt.resultCategory}
                        </span>
                      </td>
                      <td>
                        {new Date(attempt.completedAt).toLocaleDateString()}
                      </td>
                      <td>
                        <Link
                          href={`/assessment/${attempt.assessmentSlug}/result/${attempt.id}`}
                          className={styles.viewLink}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        </>
      )}
    </section>
  );
}
