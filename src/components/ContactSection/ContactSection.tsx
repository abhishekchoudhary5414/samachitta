"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flower2,
  Headphones,
  HeartHandshake,
  Leaf,
  Loader2,
  Mail,
  MapPin,
  MessageSquare,
  PenLine,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  Sprout,
  User,
  type LucideIcon,
} from "lucide-react";
import siteContact from "@/data/site-contact.json";
import styles from "./ContactSection.module.css";

const CONTACT_EMAIL = siteContact.email;
const MAX_MESSAGE = 1000;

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

const SERVICES: { label: string; Icon: LucideIcon }[] = [
  { label: "Meditation Course", Icon: Flower2 },
  { label: "Manifestation Course", Icon: Sparkles },
  { label: "1-on-1 Coaching", Icon: HeartHandshake },
  { label: "Guided Meditations", Icon: Headphones },
  { label: "General Inquiry", Icon: MessageSquare },
];

const STEPS: { Icon: LucideIcon; title: string; text: string }[] = [
  { Icon: Send, title: "Send your note", text: "Tell us what you are looking for." },
  { Icon: Clock, title: "We reply", text: "Within 1–2 business days (US Eastern Time)." },
  { Icon: Sprout, title: "Begin your practice", text: "Choose a course or book a 1-on-1 session." },
];

const PETAL_ANGLES = [0, 60, 120, 180, 240, 300];
const COUNTS = { leaves: 6, orbs: 6 };

/* Grass tufts: [x, y, scale] */
const GRASS: [number, number, number][] = [
  [30, 358, 1.2], [150, 360, 1], [420, 358, 1.2], [520, 360, 1], [940, 358, 1.3],
  [1030, 360, 1], [1230, 358, 1.2], [1350, 360, 1.3], [1420, 358, 1],
];

/* Wildflowers: [x, y, stem height, bloom style] */
const FLOWERS: [number, number, number, "gold" | "pale"][] = [
  [90, 352, 34, "gold"], [250, 356, 28, "pale"], [380, 354, 32, "gold"], [560, 356, 26, "pale"],
  [900, 352, 30, "gold"], [1010, 356, 34, "pale"], [1210, 354, 30, "gold"], [1330, 356, 36, "pale"],
];

/* ---------- Scene: sky ---------- */

function Mandala({ className }: { className: string }) {
  return (
    <svg className={`${styles.art} ${className}`} viewBox="0 0 240 240" aria-hidden="true" focusable="false">
      <circle cx="120" cy="120" r="116" />
      <circle cx="120" cy="120" r="84" />
      {PETAL_ANGLES.map((angle) => (
        <ellipse key={angle} cx="120" cy="66" rx="26" ry="46" transform={`rotate(${angle} 120 120)`} />
      ))}
    </svg>
  );
}

function Sun() {
  return (
    <svg className={styles.sun} viewBox="-100 -100 200 200" focusable="false">
      <circle className={styles.sunHalo} r="96" />
      <circle className={styles.sunRing} r="70" />
      <circle className={styles.sunCore} r="44" />
    </svg>
  );
}

function Cloud({ className }: { className: string }) {
  return (
    <svg className={`${styles.cloud} ${className}`} viewBox="0 0 220 90" focusable="false">
      <path d="M36 72C14 72 8 48 30 44C30 22 64 16 78 36C92 14 132 18 138 42C168 34 194 52 182 72Z" />
    </svg>
  );
}

function Birds({ className }: { className: string }) {
  return (
    <svg className={`${styles.birds} ${className}`} viewBox="0 0 90 40" focusable="false">
      <path className={styles.wing} d="M2 14Q10 4 18 12Q26 4 34 14" />
      <path className={styles.wing} d="M42 28Q50 18 58 26Q66 18 74 28" />
      <path className={styles.wing} d="M56 8Q62 2 68 7Q74 2 80 8" />
    </svg>
  );
}

function Butterfly({ className }: { className: string }) {
  return (
    <svg className={`${styles.butterfly} ${className}`} viewBox="0 0 24 20" focusable="false">
      <g className={styles.flap}>
        <path className={styles.wingLeft} d="M12 10C6 0 0 2 2 9C3 14 9 14 12 10Z" />
        <path className={styles.wingRight} d="M12 10C18 0 24 2 22 9C21 14 15 14 12 10Z" />
      </g>
      <path className={styles.thorax} d="M12 6V15" />
    </svg>
  );
}

/* ---------- Scene: meadow pieces ---------- */

function Tree({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path
        className={styles.trunk}
        d="M-11 0C-9-30-14-58-28-84C-12-72-3-58 0-44C3-60 12-76 30-90C20-64 15-32 12 0Z"
      />
      <g className={styles.canopy}>
        <circle className={styles.leafDark} cx="-52" cy="-112" r="44" />
        <circle className={styles.leafDark} cx="52" cy="-112" r="44" />
        <circle className={styles.leafDark} cx="0" cy="-146" r="54" />
        <circle className={styles.leafMid} cx="-64" cy="-138" r="32" />
        <circle className={styles.leafMid} cx="62" cy="-136" r="34" />
        <circle className={styles.leafMid} cx="0" cy="-184" r="38" />
        <circle className={styles.leafLight} cx="-22" cy="-168" r="24" />
        <circle className={styles.leafLight} cx="32" cy="-158" r="20" />
      </g>
    </g>
  );
}

function Pine({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.canopy}>
        <rect className={styles.trunk} x="-4" y="0" width="8" height="14" />
        <path className={styles.leafDark} d="M0-70L24-30H-24ZM0-48L32-4H-32ZM0-26L40 12H-40Z" />
      </g>
    </g>
  );
}

function Grass({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.blades}>
        <path d="M0 0C-2-14-8-24-16-32C-6-24-2-12 3 0Z" />
        <path d="M0 0C0-18 4-32 13-42C8-28 8-12 7 0Z" />
        <path d="M0 0C-5-10-13-14-22-16C-11-10-5-6 0 0Z" />
        <path d="M0 0C4-8 12-12 20-12C12-6 6-4 3 0Z" />
      </g>
    </g>
  );
}

function Wildflower({ x, y, height, tone }: { x: number; y: number; height: number; tone: "gold" | "pale" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.stemSway}>
        <line className={styles.stem} x1="0" y1="0" x2="0" y2={-height} />
        <circle className={tone === "gold" ? styles.bloomGold : styles.bloomPale} cy={-height} r="6" />
        <circle className={styles.bloomHeart} cy={-height} r="2.4" />
      </g>
    </g>
  );
}

function Lotus({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.lotus}>
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(-44)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" transform="rotate(44)" />
        <path d="M0 0C-16-8-16-24 0-34C16-24 16-8 0 0Z" />
        <circle className={styles.lotusHeart} cy="-8" r="4" />
      </g>
    </g>
  );
}

/* ---------- Scene: animals ---------- */

/* A deer standing calmly by the lake, facing right. */
function Deer({ x, y, scale }: { x: number; y: number; scale: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className={styles.deer}>
        <path className={styles.legs} d="M-28-34V0M-20-34V0M20-34V0M28-34V0" />
        <ellipse className={styles.fur} cx="0" cy="-44" rx="38" ry="16" />
        <circle className={styles.spot} cx="-14" cy="-52" r="2.2" />
        <circle className={styles.spot} cx="-2" cy="-56" r="2" />
        <circle className={styles.spot} cx="10" cy="-52" r="2.2" />
        <circle className={styles.spot} cx="-39" cy="-48" r="4" />
        <g transform="translate(0 -28)">
          <g className={styles.deerHead}>
            <path className={styles.fur} d="M24-24C32-40 36-56 40-66L52-62C50-48 48-34 44-20Z" />
            <ellipse className={styles.fur} cx="50" cy="-68" rx="12" ry="8" transform="rotate(-15 50 -68)" />
            <ellipse className={styles.snout} cx="60" cy="-64" rx="6" ry="5" />
            <circle className={styles.nose} cx="65" cy="-65" r="1.8" />
            <circle className={styles.nose} cx="52" cy="-71" r="1.6" />
            <path className={styles.fur} d="M44-74L34-86L50-78Z" />
            <path className={styles.antler} d="M46-76L43-92L37-99M43-92L49-100M51-76L55-91L61-96M55-91L53-99" />
          </g>
        </g>
      </g>
    </g>
  );
}

/* A swan floating on the lake. */
function Swan({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.swan}>
        <path className={styles.swanBody} d="M-20 2L-28-6L-16-4C-12-12 12-12 22-4C18 4-12 6-20 2Z" />
        <path className={styles.swanNeck} d="M16-6C26-14 26-26 18-32" />
        <circle className={styles.swanHead} cx="17" cy="-33" r="4.5" />
        <path className={styles.beak} d="M21-33L29-31L21-29Z" />
        <circle className={styles.nose} cx="18.5" cy="-34" r="1" />
      </g>
    </g>
  );
}

/* A rabbit sitting in the grass. */
function Rabbit({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={styles.rabbit}>
        <circle className={styles.tailPuff} cx="-9" cy="-8" r="3.5" />
        <ellipse className={styles.coat} cx="0" cy="-9" rx="10" ry="8" />
        <circle className={styles.coat} cx="8" cy="-20" r="6" />
        <ellipse className={`${styles.coat} ${styles.ear}`} cx="6" cy="-32" rx="2.4" ry="7.5" />
        <ellipse className={`${styles.coat} ${styles.ear}`} cx="11" cy="-31" rx="2.4" ry="7.5" />
        <circle className={styles.nose} cx="10" cy="-21" r="1.1" />
        <circle className={styles.snout} cx="13.5" cy="-18.5" r="1.4" />
      </g>
    </g>
  );
}

function Meadow() {
  return (
    <svg className={styles.meadow} viewBox="0 0 1440 360" preserveAspectRatio="xMidYMax slice" focusable="false">
      <path
        className={styles.hillFar}
        d="M0 232C180 192 360 202 560 228S960 252 1180 208S1380 192 1440 202V360H0Z"
      />
      <g className={styles.distant}>
        <Tree x={330} y={236} scale={0.35} />
        <Tree x={420} y={240} scale={0.3} />
        <Tree x={1000} y={226} scale={0.38} />
        <Tree x={1090} y={222} scale={0.32} />
      </g>

      <path className={styles.hillMid} d="M0 272C220 238 440 252 680 272S1100 282 1440 252V360H0Z" />
      <path className={styles.hillNear} d="M0 314C260 292 480 312 700 324S1160 320 1440 298V360H0Z" />

      <Pine x={90} y={290} scale={1.3} />
      <Tree x={210} y={300} scale={0.85} />
      <Tree x={1290} y={302} scale={0.9} />
      <Pine x={1390} y={283} scale={1.2} />

      {/* lake */}
      <ellipse className={styles.water} cx="720" cy="340" rx="240" ry="18" />
      <ellipse className={styles.waterDeep} cx="720" cy="344" rx="150" ry="9" />
      <ellipse className={styles.ripple} cx="720" cy="342" rx="90" ry="8" />
      <ellipse className={`${styles.ripple} ${styles.rippleLate}`} cx="720" cy="342" rx="90" ry="8" />
      <Lotus x={630} y={346} />
      <Lotus x={800} y={340} />
      <Lotus x={850} y={348} />
      <Swan x={715} y={344} />

      <Deer x={1130} y={322} scale={0.9} />

      <g className={styles.grass}>
        {GRASS.map(([x, y, s]) => (
          <Grass key={x} x={x} y={y} scale={s} />
        ))}
      </g>
      <Rabbit x={330} y={354} />
      {FLOWERS.map(([x, y, h, tone]) => (
        <Wildflower key={x} x={x} y={y} height={h} tone={tone} />
      ))}
    </svg>
  );
}

/* Decorative background only. */
function Scene() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <Mandala className={styles.artBg} />

      <div className={styles.sky}>
        <div className={styles.beams} />
        <Sun />
      </div>

      <Cloud className={styles.cloudA} />
      <Cloud className={styles.cloudB} />
      <Cloud className={styles.cloudC} />
      <Birds className={styles.birdsA} />
      <Birds className={styles.birdsB} />

      <div className={styles.orbs}>
        {Array.from({ length: COUNTS.orbs }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <div className={styles.leaves}>
        {Array.from({ length: COUNTS.leaves }, (_, i) => (
          <Leaf key={i} size={18} />
        ))}
      </div>

      <Butterfly className={styles.butterflyA} />
      <Butterfly className={styles.butterflyB} />

      <Meadow />
    </div>
  );
}

/* ---------- Form pieces ---------- */

function Field({
  id,
  label,
  icon: Icon,
  top = false,
  className,
  children,
}: {
  id: string;
  label: string;
  icon: LucideIcon;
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
      </div>
    </div>
  );
}

export default function ContactSection() {
  const [name, setName] = useState("");
  const [countryIso, setCountryIso] = useState("US");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [service, setService] = useState(SERVICES[0].label);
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
  const filled = [name, phone, email, message].map((v) => v.trim() !== "");
  const done = filled.filter(Boolean).length;

  return (
    <section
      id="contact"
      className={`section sectionLight ${styles.section}`}
      aria-labelledby="contact-heading"
    >
      <Scene />

      <div className="container">
        <header className={styles.head}>
          <span className="sectionEyebrow">Get in Touch</span>
          <h2 id="contact-heading" className="sectionTitle">
            Questions About Our Meditation and Manifestation Courses? Reach Out
          </h2>
          <p className={styles.desc}>
            Whether you are choosing a course or scheduling a 1-on-1 session, send us a message and
            we will reply within 1–2 business days (US Eastern Time).
          </p>
        </header>

        <div className={styles.panel}>
          <aside className={styles.aside}>
            <Mandala className={styles.artAside} />

            <h3>Let’s start a conversation</h3>
            <p className={styles.asideLead}>
              Share a few details and we will guide you to the right path.
            </p>

            <div className={styles.infoList}>
              <a href={`mailto:${CONTACT_EMAIL}`} className={styles.infoItem}>
                <span className={styles.infoIcon}>
                  <Mail size={18} aria-hidden="true" />
                </span>
                <span>{CONTACT_EMAIL}</span>
              </a>
              <a
                href="https://wa.me/447440007332"
                target="_blank"
                rel="noopener noreferrer"
                className={styles.infoItem}
              >
                <span className={styles.infoIcon}>
                  <Phone size={18} aria-hidden="true" />
                </span>
                <span>+44 7440007332 (WhatsApp)</span>
              </a>
              <div className={styles.infoItem}>
                <span className={styles.infoIcon}>
                  <MapPin size={18} aria-hidden="true" />
                </span>
                <span>Online Across the United States</span>
              </div>
            </div>

            <h4 className={styles.stepsTitle}>What happens next</h4>
            <ol className={styles.steps}>
              {STEPS.map(({ Icon, title, text }) => (
                <li key={title}>
                  <span className={styles.stepIcon}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                </li>
              ))}
            </ol>
          </aside>

          <div className={styles.formWrap}>
            {status === "success" ? (
              <div className={styles.successBox} role="status">
                <span className={styles.successIcon}>
                  <CheckCircle2 size={40} aria-hidden="true" />
                </span>
                <h3>Message Sent</h3>
                <p>Thank you for reaching out. We will reply shortly.</p>
                <button type="button" className={`btnSecondary ${styles.again}`} onClick={() => setStatus("idle")}>
                  <RotateCcw size={16} aria-hidden="true" />
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className={styles.form}>
                <div className={styles.progress} aria-hidden="true">
                  <div className={styles.segs}>
                    {filled.map((ok, i) => (
                      <span key={i} className={`${styles.seg} ${ok ? styles.on : ""}`} />
                    ))}
                  </div>
                  <Flower2 size={22} className={`${styles.bloom} ${done === 4 ? styles.ready : ""}`} />
                </div>

                <div className={styles.row2}>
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
                </div>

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
                      <ChevronDown size={18} className={styles.chevron} aria-hidden="true" />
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

                <fieldset className={styles.services}>
                  <legend>What can we help with?</legend>
                  <div className={styles.pills}>
                    {SERVICES.map(({ label, Icon }) => (
                      <label key={label} className={styles.pill}>
                        <input
                          type="radio"
                          name="service"
                          value={label}
                          checked={service === label}
                          onChange={() => setService(label)}
                        />
                        <Icon size={16} aria-hidden="true" />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>

                <Field id="home-message" label="Message" icon={PenLine} top>
                  <textarea
                    id="home-message"
                    rows={4}
                    required
                    maxLength={MAX_MESSAGE}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your message..."
                  />
                  <span className={styles.count} aria-hidden="true">
                    {message.length}/{MAX_MESSAGE}
                  </span>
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
      </div>

      {/* Leaves room so the meadow sits below the panel. */}
      <div className={styles.spacer} aria-hidden="true" />
    </section>
  );
}