"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";
import styles from "./ContactSection.module.css";

const CONTACT_EMAIL = "hello@serenapath.com";

// [ISO code, country name, dial code]: 50 countries, the original five first, then A-Z.
const COUNTRY_DATA: [string, string, string][] = [
  ["US", "United States", "+1"],
  ["CA", "Canada", "+1"],
  ["GB", "United Kingdom", "+44"],
  ["AU", "Australia", "+61"],
  ["IN", "India", "+91"],
  ["AR", "Argentina", "+54"],
  ["AT", "Austria", "+43"],
  ["BD", "Bangladesh", "+880"],
  ["BE", "Belgium", "+32"],
  ["BR", "Brazil", "+55"],
  ["CL", "Chile", "+56"],
  ["CN", "China", "+86"],
  ["CO", "Colombia", "+57"],
  ["DK", "Denmark", "+45"],
  ["EG", "Egypt", "+20"],
  ["FI", "Finland", "+358"],
  ["FR", "France", "+33"],
  ["DE", "Germany", "+49"],
  ["GR", "Greece", "+30"],
  ["HK", "Hong Kong", "+852"],
  ["ID", "Indonesia", "+62"],
  ["IE", "Ireland", "+353"],
  ["IL", "Israel", "+972"],
  ["IT", "Italy", "+39"],
  ["JP", "Japan", "+81"],
  ["KE", "Kenya", "+254"],
  ["MY", "Malaysia", "+60"],
  ["MX", "Mexico", "+52"],
  ["NP", "Nepal", "+977"],
  ["NL", "Netherlands", "+31"],
  ["NZ", "New Zealand", "+64"],
  ["NG", "Nigeria", "+234"],
  ["NO", "Norway", "+47"],
  ["PK", "Pakistan", "+92"],
  ["PH", "Philippines", "+63"],
  ["PL", "Poland", "+48"],
  ["PT", "Portugal", "+351"],
  ["RU", "Russia", "+7"],
  ["SA", "Saudi Arabia", "+966"],
  ["SG", "Singapore", "+65"],
  ["ZA", "South Africa", "+27"],
  ["KR", "South Korea", "+82"],
  ["ES", "Spain", "+34"],
  ["LK", "Sri Lanka", "+94"],
  ["SE", "Sweden", "+46"],
  ["CH", "Switzerland", "+41"],
  ["TH", "Thailand", "+66"],
  ["TR", "Turkey", "+90"],
  ["AE", "United Arab Emirates", "+971"],
  ["VN", "Vietnam", "+84"],
];

// Regional-indicator letters turn an ISO code into its flag emoji.
const flagOf = (iso: string) =>
  String.fromCodePoint(...[...iso].map((c) => 0x1f1a5 + c.charCodeAt(0)));

const COUNTRIES = COUNTRY_DATA.map(([iso, name, dial]) => ({
  iso,
  dial,
  label: `${flagOf(iso)} ${name} (${dial})`,
}));

const SERVICES = [
  "Meditation Course",
  "Manifestation Course",
  "1-on-1 Coaching",
  "Guided Meditations",
  "General Inquiry",
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];

function Field({
  id,
  label,
  icon: Icon,
  select = false,
  top = false,
  className,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
  select?: boolean;
  top?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`${styles.field} ${className ?? ""}`}>
      <label htmlFor={id}>{label}</label>
      <div className={`${styles.control} ${top ? styles.controlTop : ""}`}>
        <Icon size={18} className={styles.fieldIcon} aria-hidden="true" />
        {children}
        {select && (
          <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
        )}
      </div>
    </div>
  );
}

export default function ContactSection() {
  const [name, setName] = useState("");
  const [countryIso, setCountryIso] = useState("US");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState(SERVICES[0]);
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("loading");
    setErrorMsg("");

    const dial = COUNTRIES.find((c) => c.iso === countryIso)?.dial ?? "+1";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          subject: service,
          message: `Phone: ${dial} ${phone}\n\n${message}`,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Unable to send message.");
        return;
      }
      setStatus("success");
      setName("");
      setPhone("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
      setErrorMsg("Something went wrong. Please try again.");
    }
  };

  const loading = status === "loading";

  return (
    <section
      id="contact"
      className={`section sectionLight ${styles.section}`}
      aria-labelledby="contact-heading"
    >
      <svg
        className={styles.art}
        viewBox="0 0 240 240"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="120" cy="120" r="116" />
        <circle cx="120" cy="120" r="84" />
        {PETAL_ANGLES.map((angle) => (
          <ellipse
            key={angle}
            cx="120"
            cy="66"
            rx="26"
            ry="46"
            transform={`rotate(${angle} 120 120)`}
          />
        ))}
      </svg>

      <div className={`container ${styles.grid}`}>
        <div className={styles.intro}>
          <span className="sectionEyebrow">Get in Touch</span>
          <h2 id="contact-heading" className="sectionTitle">
            Questions About Our Meditation and Manifestation Courses? Reach Out
          </h2>
          <p className={styles.desc}>
            Whether you are choosing a course or scheduling a 1-on-1 session,
            send us a message and we will reply within 1–2 business days (US
            Eastern Time).
          </p>
          <div className={styles.infoList}>
            <a href={`mailto:${CONTACT_EMAIL}`} className={styles.infoItem}>
              <span className={styles.infoIcon}>
                <Mail size={18} aria-hidden="true" />
              </span>
              <span>{CONTACT_EMAIL}</span>
            </a>
            <div className={styles.infoItem}>
              <span className={styles.infoIcon}>
                <MapPin size={18} aria-hidden="true" />
              </span>
              <span>Online Across the United States</span>
            </div>
          </div>
        </div>

        <div className={styles.formCard}>
          {status === "success" ? (
            <div className={styles.successBox} role="status">
              <span className={styles.successIcon}>
                <CheckCircle2 size={40} aria-hidden="true" />
              </span>
              <h3>Message Sent</h3>
              <p>Thank you for reaching out. We will reply shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.form}>
              <Field id="home-name" label="Name" icon={User}>
                <input
                  id="home-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                />
              </Field>

              <div className={styles.field}>
                <label htmlFor="home-phone">Phone Number</label>
                <div className={styles.phoneRow}>
                  <div className={styles.control}>
                    <select
                      aria-label="Country code"
                      value={countryIso}
                      onChange={(e) => setCountryIso(e.target.value)}
                      className={styles.codeSelect}
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c.iso} value={c.iso}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={18}
                      className={styles.chevron}
                      aria-hidden="true"
                    />
                  </div>
                  <div className={styles.control}>
                    <Phone size={18} className={styles.fieldIcon} aria-hidden="true" />
                    <input
                      id="home-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={15}
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      placeholder="Phone number"
                    />
                  </div>
                </div>
              </div>

              <div className={styles.row2}>
                <Field id="home-email" label="Email" icon={Mail}>
                  <input
                    id="home-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                  />
                </Field>
                <Field id="home-service" label="Service" icon={Sparkles} select>
                  <select
                    id="home-service"
                    value={service}
                    onChange={(e) => setService(e.target.value)}
                  >
                    {SERVICES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field id="home-message" label="Message" icon={MessageSquare} top>
                <textarea
                  id="home-message"
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message..."
                />
              </Field>

              {status === "error" && (
                <p className={styles.errorMsg} role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
                className={`btnPrimary ${styles.submit}`}
              >
                {loading ? "Sending..." : "Send Message"}
                {loading ? (
                  <Loader2 size={18} className={styles.spinner} aria-hidden="true" />
                ) : (
                  <Send size={18} aria-hidden="true" />
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}