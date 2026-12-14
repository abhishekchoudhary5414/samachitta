"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, CheckCircle2, Flower2, LoaderCircle, Mail, Moon, Phone, Sparkles, User, X } from "lucide-react";
import styles from "./LeadMagnetPopup.module.css";

const STORAGE_KEY = "serena_lead_magnet_dismissed";

const COUNTRIES = [
  { iso: "US", flag: "🇺🇸", dial: "+1" },
  { iso: "CA", flag: "🇨🇦", dial: "+1" },
  { iso: "GB", flag: "🇬🇧", dial: "+44" },
  { iso: "AU", flag: "🇦🇺", dial: "+61" },
  { iso: "IN", flag: "🇮🇳", dial: "+91" },
  { iso: "DE", flag: "🇩🇪", dial: "+49" },
  { iso: "FR", flag: "🇫🇷", dial: "+33" },
  { iso: "ES", flag: "🇪🇸", dial: "+34" },
  { iso: "IT", flag: "🇮🇹", dial: "+39" },
  { iso: "NL", flag: "🇳🇱", dial: "+31" },
  { iso: "BE", flag: "🇧🇪", dial: "+32" },
  { iso: "CH", flag: "🇨🇭", dial: "+41" },
  { iso: "AT", flag: "🇦🇹", dial: "+43" },
  { iso: "SE", flag: "🇸🇪", dial: "+46" },
  { iso: "NO", flag: "🇳🇴", dial: "+47" },
  { iso: "DK", flag: "🇩🇰", dial: "+45" },
  { iso: "FI", flag: "🇫🇮", dial: "+358" },
  { iso: "IE", flag: "🇮🇪", dial: "+353" },
  { iso: "PT", flag: "🇵🇹", dial: "+351" },
  { iso: "PL", flag: "🇵🇱", dial: "+48" },
  { iso: "GR", flag: "🇬🇷", dial: "+30" },
  { iso: "CZ", flag: "🇨🇿", dial: "+420" },
  { iso: "RO", flag: "🇷🇴", dial: "+40" },
  { iso: "HU", flag: "🇭🇺", dial: "+36" },
  { iso: "NZ", flag: "🇳🇿", dial: "+64" },
  { iso: "SG", flag: "🇸🇬", dial: "+65" },
  { iso: "JP", flag: "🇯🇵", dial: "+81" },
  { iso: "KR", flag: "🇰🇷", dial: "+82" },
  { iso: "CN", flag: "🇨🇳", dial: "+86" },
  { iso: "HK", flag: "🇭🇰", dial: "+852" },
  { iso: "TW", flag: "🇹🇼", dial: "+886" },
  { iso: "MY", flag: "🇲🇾", dial: "+60" },
  { iso: "TH", flag: "🇹🇭", dial: "+66" },
  { iso: "PH", flag: "🇵🇭", dial: "+63" },
  { iso: "ID", flag: "🇮🇩", dial: "+62" },
  { iso: "VN", flag: "🇻🇳", dial: "+84" },
  { iso: "AE", flag: "🇦🇪", dial: "+971" },
  { iso: "SA", flag: "🇸🇦", dial: "+966" },
  { iso: "IL", flag: "🇮🇱", dial: "+972" },
  { iso: "TR", flag: "🇹🇷", dial: "+90" },
  { iso: "ZA", flag: "🇿🇦", dial: "+27" },
  { iso: "NG", flag: "🇳🇬", dial: "+234" },
  { iso: "KE", flag: "🇰🇪", dial: "+254" },
  { iso: "EG", flag: "🇪🇬", dial: "+20" },
  { iso: "MX", flag: "🇲🇽", dial: "+52" },
  { iso: "BR", flag: "🇧🇷", dial: "+55" },
  { iso: "AR", flag: "🇦🇷", dial: "+54" },
  { iso: "CL", flag: "🇨🇱", dial: "+56" },
  { iso: "CO", flag: "🇨🇴", dial: "+57" },
  { iso: "PE", flag: "🇵🇪", dial: "+51" },
];

const SERVICES = [
  { name: "Meditation Course", Icon: Flower2 },
  { name: "Manifestation Course", Icon: Sparkles },
  { name: "1-on-1 Coaching", Icon: User },
  { name: "Not sure yet", Icon: Moon },
];

const EMPTY = { name: "", iso: "US", phone: "", email: "", service: "" };

export default function LeadMagnetPopup() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [form, setForm] = useState(EMPTY);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(STORAGE_KEY)) return;
    } catch {
      // Storage blocked: still show the popup
    }
    const timer = setTimeout(() => {
      if (dialog.current && !dialog.current.open) {
        dialog.current.showModal();
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const remember = () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors
    }
  };

  const close = () => dialog.current?.close();
  const update = (patch: Partial<typeof EMPTY>) => setForm((current) => ({ ...current, ...patch }));

  const dial = COUNTRIES.find((c) => c.iso === form.iso)!.dial;
  const phonePattern = dial === "+1" ? "[0-9]{10}" : "[0-9]{6,14}";
  const filled = [
    form.name.trim().length > 1,
    new RegExp(`^${phonePattern}$`).test(form.phone),
    /^\S+@\S+\.\S+$/.test(form.email),
    form.service !== "",
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setError("");
    const { iso, phone, ...rest } = form;

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...rest, country: iso, phone: `${dial}${phone}` }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to subscribe. Please try again.");
      }
      setStatus("success");
      remember();
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
  };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="lead-title" onClose={remember}>
      <button type="button" onClick={close} className={styles.close} aria-label="Close popup">
        <X size={20} aria-hidden="true" />
      </button>

      <div className={styles.layout}>
        {status === "success" ? (
          <div className={styles.success} role="status">
            <CheckCircle2 size={56} strokeWidth={1.25} aria-hidden="true" />
            <h3>You&apos;re in, {form.name.trim().split(" ")[0]}!</h3>
            <p>Check your inbox for your free starter guide.</p>
            <p>Would you like to take a quick 3–5 minute Mental Wellness Test?</p>
            <Link
              href="/assessment/mental-wellness"
              onClick={close}
              className="btnPrimary"
            >
              Take Mental Wellness Test
            </Link>
            <button type="button" onClick={close} className="btnSecondary">Continue Exploring</button>
          </div>
        ) : (
          <form onSubmit={submit} className={styles.form}>
            <p className={styles.lead}>Start your mindfulness practice this week.</p>
            <div className={styles.progress} aria-hidden="true">
              {filled.map((done, i) => (
                <span key={i} data-done={done} />
              ))}
            </div>

            <label className={styles.field}>
              <User size={18} aria-hidden="true" />
              <input required minLength={2} autoComplete="given-name" placeholder="Your name" aria-label="Name"
                value={form.name} onChange={(e) => update({ name: e.target.value })} />
              {filled[0] && <Check size={18} aria-hidden="true" />}
            </label>

            <div className={styles.field}>
              <Phone size={18} aria-hidden="true" />
              <select aria-label="Country code" value={form.iso} onChange={(e) => update({ iso: e.target.value })}>
                {COUNTRIES.map((c) => (
                  <option key={c.iso} value={c.iso}>{c.flag} {c.iso} {c.dial}</option>
                ))}
              </select>
              <input required type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Phone number"
                aria-label="Phone number" pattern={phonePattern}
                title={dial === "+1" ? "Enter a 10-digit phone number" : "Enter 6 to 14 digits"}
                value={form.phone} onChange={(e) => update({ phone: e.target.value.replace(/\D/g, "") })} />
              {filled[1] && <Check size={18} aria-hidden="true" />}
            </div>

            <label className={styles.field}>
              <Mail size={18} aria-hidden="true" />
              <input required type="email" autoComplete="email" placeholder="Email address" aria-label="Email address"
                value={form.email} onChange={(e) => update({ email: e.target.value })} />
              {filled[2] && <Check size={18} aria-hidden="true" />}
            </label>

            <fieldset className={styles.services}>
              <legend>Which service interests you?</legend>
              {SERVICES.map(({ name, Icon }) => (
                <label key={name}>
                  <input type="radio" name="service" required checked={form.service === name}
                    onChange={() => update({ service: name })} />
                  <Icon size={18} aria-hidden="true" />
                  {name}
                </label>
              ))}
            </fieldset>

            {error && <p className={styles.error} role="alert">{error}</p>}

            <button type="submit" disabled={status === "loading"} className={`btnPrimary ${styles.submit}`}>
              {status === "loading" ? "Sending..." : "Send My Free Guide"}
              {status === "loading"
                ? <LoaderCircle size={18} className={styles.spinner} aria-hidden="true" />
                : <ArrowRight size={18} aria-hidden="true" />}
            </button>
            <button type="button" onClick={close} className={styles.skip}>No thanks, maybe later</button>
          </form>
        )}
      </div>
    </dialog>
  );
}