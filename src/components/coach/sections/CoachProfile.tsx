"use client";

import React, { useState } from "react";
import styles from "./CoachProfile.module.css";

export default function CoachProfile({
  initialShortBio,
  initialBiography,
  initialSpecializations,
  initialLanguages,
  onSaved,
}: {
  initialShortBio: string;
  initialBiography: string;
  initialSpecializations: string[];
  initialLanguages: string[];
  onSaved: () => Promise<void>;
}) {
  const [shortBio, setShortBio] = useState(initialShortBio);
  const [biography, setBiography] = useState(initialBiography);
  const [specializations, setSpecializations] = useState(
    initialSpecializations.join(", ")
  );
  const [languages, setLanguages] = useState(initialLanguages.join(", "));
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch("/api/coach/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shortBio,
          biography,
          specializations: specializations
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          languages: languages
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      if (res.ok) {
        setSavedMsg("Profile updated successfully.");
        await onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.section}>
      <h2 className={styles.heading}>Update Profile</h2>
      {savedMsg && <p className={styles.success}>{savedMsg}</p>}
      <form onSubmit={handleSubmit} className={styles.form}>
        <label className={styles.label}>
          Short Introduction
          <input
            type="text"
            value={shortBio}
            onChange={(e) => setShortBio(e.target.value)}
            required
            className={styles.input}
          />
        </label>
        <label className={styles.label}>
          Biography
          <textarea
            value={biography}
            onChange={(e) => setBiography(e.target.value)}
            required
            rows={4}
            className={styles.input}
          />
        </label>
        <label className={styles.label}>
          Specializations (comma-separated)
          <input
            type="text"
            value={specializations}
            onChange={(e) => setSpecializations(e.target.value)}
            className={styles.input}
          />
        </label>
        <label className={styles.label}>
          Languages (comma-separated)
          <input
            type="text"
            value={languages}
            onChange={(e) => setLanguages(e.target.value)}
            className={styles.input}
          />
        </label>
        <button type="submit" disabled={saving} className={styles.primaryBtn}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </section>
  );
}
