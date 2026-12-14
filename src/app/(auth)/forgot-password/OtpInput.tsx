"use client";

import { useRef, type ChangeEvent, type ClipboardEvent, type KeyboardEvent } from "react";
import styles from "./ForgotPassword.module.css";

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  labelledBy: string;
  length?: number;
  disabled?: boolean;
}

/* One box per digit. `value` is the joined code; focus never skips past the first empty box. */
export function OtpInput({ value, onChange, labelledBy, length = 6, disabled }: OtpInputProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const focusAt = (i: number) => refs.current[Math.min(Math.max(i, 0), length - 1)]?.focus();

  const handleChange = (i: number, e: ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, "");
    if (!digits) {
      onChange(value.slice(0, i) + value.slice(i + 1));
      return;
    }
    onChange((value.slice(0, i) + digits + value.slice(i + digits.length)).slice(0, length));
    focusAt(i + digits.length);
  };

  const handleKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !value[i] && i > 0) {
      e.preventDefault();
      onChange(value.slice(0, i - 1) + value.slice(i));
      focusAt(i - 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusAt(i - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      focusAt(i + 1);
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!digits) return;
    onChange(digits);
    focusAt(digits.length);
  };

  return (
    <div className={styles.otp} role="group" aria-labelledby={labelledBy}>
      {Array.from({ length }, (_, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={styles.otpBox}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          autoFocus={i === 0}
          disabled={disabled}
          value={value[i] ?? ""}
          aria-label={`Digit ${i + 1} of ${length}`}
          data-filled={Boolean(value[i])}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
          onFocus={(e) => {
            if (i > value.length) focusAt(value.length);
            else e.target.select();
          }}
        />
      ))}
    </div>
  );
}