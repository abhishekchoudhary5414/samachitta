"use client";

import { useState } from "react";
import { Check, Circle, Eye, EyeOff, Lock } from "lucide-react";
import styles from "./ForgotPassword.module.css";

/* Single source of truth for password rules. The server should enforce the same ones. */
const RULES = [
  { id: "length", label: "At least 8 characters", test: (p: string) => p.length >= 8 },
  { id: "upper", label: "One uppercase letter", test: (p: string) => /[A-Z]/.test(p) },
  { id: "lower", label: "One lowercase letter", test: (p: string) => /[a-z]/.test(p) },
  { id: "number", label: "One number", test: (p: string) => /\d/.test(p) },
  { id: "symbol", label: "One special character", test: (p: string) => /[^A-Za-z0-9]/.test(p) },
];

const STRENGTH_LABELS = ["", "Weak", "Weak", "Fair", "Good", "Strong"];

export const isStrongPassword = (password: string) => RULES.every((r) => r.test(password));

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  describedBy?: string;
  invalid?: boolean;
}

export function PasswordField({ id, label, value, onChange, autoFocus, describedBy, invalid }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.control}>
        <Lock size={18} className={styles.controlIcon} aria-hidden="true" />
        <input
          id={id}
          type={visible ? "text" : "password"}
          className={`${styles.input} ${styles.inputWithToggle}`}
          autoComplete="new-password"
          autoFocus={autoFocus}
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
          aria-invalid={invalid}
        />
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
        >
          {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}

export function PasswordChecklist({ id, password }: { id: string; password: string }) {
  const checks = RULES.map((rule) => ({ ...rule, met: rule.test(password) }));
  const score = checks.filter((c) => c.met).length;
  const level = Math.min(4, Math.max(score - 1, score > 0 ? 1 : 0));

  return (
    <div id={id} className={styles.rulesBox}>
      <div className={styles.meterRow}>
        <div className={styles.meter} data-level={level} aria-hidden="true">
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className={styles.meterBar} data-on={n <= level} />
          ))}
        </div>
        <span className={styles.meterLabel} aria-live="polite">
          {score > 0 ? `Strength: ${STRENGTH_LABELS[score]}` : "Strength"}
        </span>
      </div>

      <ul className={styles.rules}>
        {checks.map(({ id: ruleId, label, met }) => (
          <li key={ruleId} className={styles.rule} data-met={met}>
            {met ? <Check size={14} aria-hidden="true" /> : <Circle size={14} aria-hidden="true" />}
            <span className={styles.srOnly}>{met ? "Met: " : "Not met: "}</span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}