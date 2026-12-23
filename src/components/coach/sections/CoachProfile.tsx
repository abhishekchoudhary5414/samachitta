"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  ImagePlus,
  Globe,
  Languages,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import CountryTimezoneSelector from "@/components/timezone/CountryTimezoneSelector";
import CoachAvailabilityManager from "@/components/coach/CoachAvailabilityManager";
import { compressImage } from "@/components/admin/compressImages";
import styles from "./CoachProfile.module.css";

/* ---------- Config ---------- */
type SectionId = "details" | "expertise" | "location" | "availability" | "preview";

const SECTIONS: { id: SectionId; label: string; desc: string; Icon: LucideIcon }[] = [
  { id: "details", label: "Basic details", desc: "Introduction and biography", Icon: UserRound },
  { id: "expertise", label: "Expertise", desc: "Specializations and languages", Icon: Sparkles },
  { id: "location", label: "Location", desc: "Country and time zone", Icon: Globe },
  { id: "availability", label: "Availability", desc: "Weekly schedule", Icon: CalendarClock },
  { id: "preview", label: "Preview", desc: "How students see you", Icon: Eye },
];

const SHORT_BIO_MAX = 160;
const BIO_MIN = 100;
const SPECIALIZATION_IDEAS = ["Mindfulness", "Breathwork", "Yoga Nidra", "Stress Relief", "Sleep"];
const LANGUAGE_IDEAS = ["English", "Hindi", "Sanskrit", "Tamil", "Bengali"];

interface ProfileValues {
  name: string;
  shortBio: string;
  biography: string;
  profileImage: string;
  specializations: string[];
  languages: string[];
  philosophy: string;
  qualifications: string;
  certifications: string;
  country: string;
  timezone: string;
}

interface Toast {
  type: "success" | "error";
  text: string;
}

/* ---------- Tag input ---------- */
function TagInput({
  label,
  helper,
  values,
  onChange,
  placeholder,
  ideas,
}: {
  label: string;
  helper: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  ideas: string[];
}) {
  const id = useId();
  const [draft, setDraft] = useState("");

  const merge = (parts: string[]) => {
    const next = [...values];
    parts
      .map((p) => p.trim())
      .filter(Boolean)
      .forEach((p) => {
        if (!next.some((v) => v.toLowerCase() === p.toLowerCase())) next.push(p);
      });
    if (next.length !== values.length) onChange(next);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (v.includes(",")) {
      const parts = v.split(",");
      merge(parts.slice(0, -1));
      setDraft(parts[parts.length - 1]);
    } else {
      setDraft(v);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      merge([draft]);
      setDraft("");
    } else if (e.key === "Backspace" && !draft && values.length) {
      onChange(values.slice(0, -1));
    }
  };

  const suggestions = ideas.filter((i) => !values.some((v) => v.toLowerCase() === i.toLowerCase()));

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.tagBox}>
        {values.map((v) => (
          <span key={v} className={styles.tag}>
            {v}
            <button type="button" className={styles.tagRemove} onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`}>
              <X aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={draft}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            merge([draft]);
            setDraft("");
          }}
          placeholder={values.length ? "Add another" : placeholder}
          className={styles.tagInput}
        />
      </div>
      <p className={styles.hint}>{helper}</p>
      {suggestions.length > 0 && (
        <div className={styles.suggest}>
          <span className={styles.suggestLabel}>Suggested</span>
          {suggestions.map((s) => (
            <button key={s} type="button" className={styles.suggestBtn} onClick={() => merge([s])}>
              <Plus aria-hidden="true" />
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- Main ---------- */
export default function CoachProfile({
  initialName,
  initialProfileImage,
  initialShortBio,
  initialBiography,
  initialSpecializations,
  initialLanguages,
  initialPhilosophy,
  initialQualifications,
  initialCertifications,
  initialCountry,
  initialTimezone,
  onSaved,
}: {
  initialName: string;
  initialProfileImage: string | null;
  initialShortBio: string;
  initialBiography: string;
  initialSpecializations: string[];
  initialLanguages: string[];
  initialPhilosophy: string | null;
  initialQualifications: string | null;
  initialCertifications: string | null;
  initialCountry: string | null;
  initialTimezone: string;
  onSaved: () => Promise<void>;
}) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const [active, setActive] = useState<SectionId>("details");
  const [name, setName] = useState(initialName);
  const [profileImage, setProfileImage] = useState(initialProfileImage || "");
  const [shortBio, setShortBio] = useState(initialShortBio);
  const [biography, setBiography] = useState(initialBiography);
  const [specializations, setSpecializations] = useState(initialSpecializations);
  const [languages, setLanguages] = useState(initialLanguages);
  const [philosophy, setPhilosophy] = useState(initialPhilosophy || "");
  const [qualifications, setQualifications] = useState(initialQualifications || "");
  const [certifications, setCertifications] = useState(initialCertifications || "");
  const [country, setCountry] = useState(initialCountry || "");
  const [timezone, setTimezone] = useState(initialTimezone);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [avatarImageFailed, setAvatarImageFailed] = useState(false);
  const [baseline, setBaseline] = useState<ProfileValues>({
    name: initialName,
    shortBio: initialShortBio,
    biography: initialBiography,
    profileImage: initialProfileImage || "",
    specializations: initialSpecializations,
    languages: initialLanguages,
    philosophy: initialPhilosophy || "",
    qualifications: initialQualifications || "",
    certifications: initialCertifications || "",
    country: initialCountry || "",
    timezone: initialTimezone,
  });

  const current: ProfileValues = { name, shortBio, biography, profileImage, specializations, languages, philosophy, qualifications, certifications, country, timezone };
  const dirty = useMemo(
    () => JSON.stringify(current) !== JSON.stringify(baseline),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [name, shortBio, biography, profileImage, specializations, languages, philosophy, qualifications, certifications, country, timezone, baseline],
  );

  /* Completeness */
  const checks: { label: string; ok: boolean; section: SectionId }[] = [
    { label: "Add your name", ok: name.trim().length > 0, section: "details" },
    { label: "Add a short introduction", ok: shortBio.trim().length > 0, section: "details" },
    { label: `Write a biography of ${BIO_MIN}+ characters`, ok: biography.trim().length >= BIO_MIN, section: "details" },
    { label: "Add a specialization", ok: specializations.length > 0, section: "expertise" },
    { label: "Add a language", ok: languages.length > 0, section: "expertise" },
    { label: "Choose your time zone", ok: Boolean(timezone), section: "location" },
  ];
  const completed = checks.filter((c) => c.ok).length;
  const percent = Math.round((completed / checks.length) * 100);
  const nextStep = checks.find((c) => !c.ok);
  const sectionDone: Partial<Record<SectionId, boolean>> = {
    details: checks[0].ok && checks[1].ok && checks[2].ok,
    expertise: checks[3].ok && checks[4].ok,
    location: checks[5].ok,
  };

  /* Toast auto-dismiss */
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  /* Cmd/Ctrl+S to save, warn before leaving with unsaved changes */
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) formRef.current?.requestSubmit();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("beforeunload", onUnload);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [dirty, saving]);

  const handleDiscard = () => {
    setShortBio(baseline.shortBio);
    setName(baseline.name);
    setBiography(baseline.biography);
    setProfileImage(baseline.profileImage);
    setSpecializations(baseline.specializations);
    setLanguages(baseline.languages);
    setPhilosophy(baseline.philosophy);
    setQualifications(baseline.qualifications);
    setCertifications(baseline.certifications);
    setCountry(baseline.country);
    setTimezone(baseline.timezone);
    setShowErrors(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !shortBio.trim() || !biography.trim()) {
      setShowErrors(true);
      setActive("details");
      setToast({ type: "error", text: "Add a short introduction and biography to continue." });
      return;
    }
    setSaving(true);
    try {
      if (country !== baseline.country || timezone !== baseline.timezone) {
        const preferences = await fetch("/api/account/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ countryCode: country, timezone }),
        });
        if (preferences.status === 409) {
          const data = await preferences.json();
          if (!data.confirmationRequired) throw new Error(data.error || "Location could not be saved.");
          if (!window.confirm(`${data.error} Continue?`)) {
            setSaving(false);
            return;
          }
          const confirmed = await fetch("/api/account/preferences", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ countryCode: country, timezone, confirmAvailabilityTimezone: true }),
          });
          if (!confirmed.ok) throw new Error("Location could not be saved.");
        } else if (!preferences.ok) {
          const data = await preferences.json().catch(() => null);
          throw new Error(data?.error || "Location could not be saved.");
        }
      }

      const profileResponse = await fetch("/api/coach/dashboard", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: current.name,
          shortBio: current.shortBio,
          biography: current.biography,
          profileImage: current.profileImage,
          specializations: current.specializations,
          languages: current.languages,
          philosophy: current.philosophy,
          qualifications: current.qualifications,
          certifications: current.certifications,
        }),
      });
      if (!profileResponse.ok) {
        const data = await profileResponse.json().catch(() => null);
        throw new Error(data?.error || "Profile details could not be saved.");
      }
      setBaseline(current);
      setShowErrors(false);
      setToast({ type: "success", text: "Profile updated successfully." });
      await onSaved();
    } catch (reason) {
      setToast({ type: "error", text: reason instanceof Error ? reason.message : "We couldn't save your profile. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const shortInvalid = showErrors && !shortBio.trim();
  const bioInvalid = showErrors && !biography.trim();

  return (
    <div className={styles.profile}>
      {/* Cover */}
      <div className={styles.cover} aria-hidden="true">
        <svg className={styles.coverScene} viewBox="0 0 1200 220" preserveAspectRatio="xMidYMax slice" focusable="false">
          <circle className={styles.sunGlow} cx="940" cy="84" r="64" />
          <circle className={styles.sun} cx="940" cy="84" r="30" />
          <g className={`${styles.cloud} ${styles.cloudSlow}`}>
            <path className={styles.cloudShade} d="M180 80h150a22 22 0 0 0 0-44 30 30 0 0 0-56-8 26 26 0 0 0-44 14 19 19 0 0 0-50 38z" />
            <path className={styles.cloudBody} d="M186 74h138a18 18 0 0 0 0-36 26 26 0 0 0-48-6 22 22 0 0 0-38 12 16 16 0 0 0-52 30z" />
          </g>
          <g className={`${styles.cloud} ${styles.cloudFast}`}>
            <path className={styles.cloudBody} d="M620 60h100a14 14 0 0 0 0-28 20 20 0 0 0-38-4 16 16 0 0 0-30 10 11 11 0 0 0-32 22z" />
          </g>
          <path className={styles.mountain} d="M0 170L160 96 270 146 420 70 590 160 760 90 940 164 1080 106 1200 150V220H0Z" />
          <path className={styles.hillBack} d="M0 160C200 128 420 156 640 144S1000 122 1200 150V220H0Z" />
          <path className={styles.hillFront} d="M0 186C260 164 520 182 760 174S1060 162 1200 180V220H0Z" />
          <g transform="translate(0 188)">
            <g className={styles.waveA}>
              <path className={styles.waveAShape} d="M0 14Q150 2 300 14T600 14T900 14T1200 14T1500 14T1800 14T2100 14T2400 14V40H0Z" />
            </g>
            <g className={styles.waveB}>
              <path className={styles.waveBShape} d="M0 20Q150 10 300 20T600 20T900 20T1200 20T1500 20T1800 20T2100 20T2400 20V40H0Z" />
            </g>
          </g>
          <g transform="translate(300 204)">
            <g className={styles.lotus}>
              <path className={styles.petal} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(-50)" />
              <path className={styles.petal} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(50)" />
              <path className={styles.petalMain} d="M0 0C-10-12-8-30 0-40 8-30 10-12 0 0Z" />
            </g>
            <ellipse className={styles.ripple} cx="0" cy="2" rx="28" ry="5" />
          </g>
          <path className={`${styles.bird} ${styles.birdOne}`} d="M0 0q6-7 12 0q6-7 12 0" />
          <path className={`${styles.bird} ${styles.birdTwo}`} d="M0 0q5-6 10 0q5-6 10 0" />
        </svg>
      </div>

      {/* Identity */}
      <header className={styles.identity}>
        <div className={styles.avatarWrap}>
          <svg className={styles.avatarRing} viewBox="0 0 88 88" aria-hidden="true">
            <g transform="rotate(-90 44 44)">
              <circle className={styles.ringTrack} cx="44" cy="44" r="40" pathLength={100} />
              <circle className={styles.ringValue} cx="44" cy="44" r="40" pathLength={100} strokeDasharray={`${percent} 100`} />
            </g>
          </svg>
          <span className={styles.avatar}>
            {profileImage && !avatarImageFailed ? (
              <img src={profileImage} alt={`${name || "Coach"} profile`} onError={() => setAvatarImageFailed(true)} />
            ) : (
              <UserRound aria-hidden="true" />
            )}
          </span>
        </div>

        <div className={styles.identityText}>
          <h2 className={styles.title}>Coach profile</h2>
          <p className={styles.sub}>
            {percent}% complete
            {nextStep ? "" : " · Looking great"}
          </p>
        </div>

        {nextStep && (
          <button type="button" className={styles.nextBtn} onClick={() => setActive(nextStep.section)}>
            <span>{nextStep.label}</span>
            <ChevronRight aria-hidden="true" />
          </button>
        )}
      </header>

      <div className={styles.body}>
        {/* Section navigation */}
        <nav className={styles.nav} aria-label="Profile sections">
          {SECTIONS.map(({ id, label, desc, Icon }) => (
            <button
              key={id}
              type="button"
              className={`${styles.navItem} ${active === id ? styles.navItemActive : ""}`}
              aria-current={active === id ? "page" : undefined}
              onClick={() => setActive(id)}
            >
              <span className={styles.navIcon}>
                <Icon aria-hidden="true" />
              </span>
              <span className={styles.navText}>
                <span className={styles.navLabel}>{label}</span>
                <span className={styles.navDesc}>{desc}</span>
              </span>
              {sectionDone[id] && <Check className={styles.navDone} aria-label="Completed" />}
            </button>
          ))}
        </nav>

        <div className={styles.content}>
          <form id={formId} ref={formRef} onSubmit={handleSubmit} noValidate className={styles.form}>
            {/* Basic details */}
            <section className={styles.panel} hidden={active !== "details"}>
              <div className={styles.panelHead}>
                <h3 className={styles.panelTitle}>Basic details</h3>
                <p className={styles.panelDesc}>This is the first thing students read on your profile.</p>
              </div>

              <div className={styles.photoField}>
                <div className={styles.photoPreview}>
                  {profileImage ? <img src={profileImage} alt="Your profile" /> : <UserRound aria-hidden="true" />}
                </div>
                <div className={styles.photoActions}>
                  <label className={styles.photoBtn}>
                    {photoUploading ? <Loader2 className={styles.spin} aria-hidden="true" /> : <ImagePlus aria-hidden="true" />}
                    {photoUploading ? "Uploading photo…" : profileImage ? "Change profile photo" : "Upload profile photo"}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={photoUploading || saving}
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        event.target.value = "";
                        if (!file) return;
                        setPhotoUploading(true);
                        try {
                          const formData = new FormData();
                          formData.append("file", await compressImage(file, 1200, 5 * 1024 * 1024));
                          const response = await fetch("/api/coach/profile-image", { method: "POST", body: formData });
                          const result = await response.json();
                          if (!response.ok) throw new Error(result.error || "Photo upload failed.");
                          setProfileImage(result.imageUrl);
                          setToast({ type: "success", text: "Photo uploaded. Save your profile to publish it." });
                        } catch (error) {
                          setToast({ type: "error", text: error instanceof Error ? error.message : "Photo upload failed." });
                        } finally {
                          setPhotoUploading(false);
                        }
                      }}
                    />
                  </label>
                  {profileImage && <button type="button" className={styles.removePhotoBtn} onClick={() => setProfileImage("")} disabled={saving || photoUploading}>Remove photo</button>}
                  <p className={styles.hint}>PNG, JPEG or WebP · 5 MB max</p>
                </div>
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-name`}>Display name</label>
                <input id={`${formId}-name`} type="text" maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className={styles.input} />
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-short`}>
                  Short introduction
                  <span className={`${styles.counter} ${shortBio.length > SHORT_BIO_MAX ? styles.counterWarn : ""}`}>
                    {shortBio.length}/{SHORT_BIO_MAX}
                  </span>
                </label>
                <input
                  id={`${formId}-short`}
                  type="text"
                  value={shortBio}
                  onChange={(e) => setShortBio(e.target.value)}
                  placeholder="One line that captures your teaching style"
                  aria-invalid={shortInvalid}
                  className={`${styles.input} ${shortInvalid ? styles.inputInvalid : ""}`}
                />
                {shortInvalid && <p className={styles.error}>Add a short introduction.</p>}
              </div>

              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-bio`}>
                  Biography
                  <span className={`${styles.counter} ${biography.trim().length >= BIO_MIN ? styles.counterOk : ""}`}>
                    {biography.length} characters
                  </span>
                </label>
                <textarea
                  id={`${formId}-bio`}
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  rows={7}
                  placeholder="Share your journey, training and how you guide students"
                  aria-invalid={bioInvalid}
                  className={`${styles.input} ${styles.textarea} ${bioInvalid ? styles.inputInvalid : ""}`}
                />
                {bioInvalid ? (
                  <p className={styles.error}>Add a biography.</p>
                ) : (
                  <p className={styles.hint}>Aim for at least {BIO_MIN} characters.</p>
                )}
              </div>
            </section>

            {/* Expertise */}
            <section className={styles.panel} hidden={active !== "expertise"}>
              <div className={styles.panelHead}>
                <h3 className={styles.panelTitle}>Expertise</h3>
                <p className={styles.panelDesc}>Help students find the right coach for their goals.</p>
              </div>
              <TagInput
                label="Specializations"
                helper="Press Enter or comma to add."
                values={specializations}
                onChange={setSpecializations}
                placeholder="e.g. Mindfulness"
                ideas={SPECIALIZATION_IDEAS}
              />
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-philosophy`}>Coaching philosophy</label>
                <textarea id={`${formId}-philosophy`} value={philosophy} maxLength={2000} onChange={(event) => setPhilosophy(event.target.value)} rows={4} placeholder="Share the principles that guide your coaching." className={`${styles.input} ${styles.textarea}`} />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-qualifications`}>Qualifications</label>
                <textarea id={`${formId}-qualifications`} value={qualifications} maxLength={2000} onChange={(event) => setQualifications(event.target.value)} rows={3} placeholder="Degrees, training or qualifications." className={`${styles.input} ${styles.textarea}`} />
              </div>
              <div className={styles.field}>
                <label className={styles.label} htmlFor={`${formId}-certifications`}>Certifications</label>
                <textarea id={`${formId}-certifications`} value={certifications} maxLength={2000} onChange={(event) => setCertifications(event.target.value)} rows={3} placeholder="Relevant certifications." className={`${styles.input} ${styles.textarea}`} />
              </div>
              <TagInput
                label="Languages"
                helper="Languages you can coach in."
                values={languages}
                onChange={setLanguages}
                placeholder="e.g. English"
                ideas={LANGUAGE_IDEAS}
              />
            </section>

            {/* Location */}
            <section className={styles.panel} hidden={active !== "location"}>
              <div className={styles.panelHead}>
                <h3 className={styles.panelTitle}>Location</h3>
                <p className={styles.panelDesc}>Session times are shown to students in your time zone.</p>
              </div>
              <CountryTimezoneSelector
                countryCode={country}
                timezone={timezone}
                onChange={(nextCountry, nextTz) => {
                  setCountry(nextCountry);
                  setTimezone(nextTz);
                }}
              />
            </section>
          </form>

          {/* Availability (saves on its own) */}
          <section className={styles.panel} hidden={active !== "availability"}>
            <div className={styles.panelHead}>
              <h3 className={styles.panelTitle}>Availability</h3>
              <p className={styles.panelDesc}>Set the hours students can book you.</p>
            </div>
            <CoachAvailabilityManager />
          </section>

          {/* Preview */}
          <section className={styles.panel} hidden={active !== "preview"}>
            <div className={styles.panelHead}>
              <h3 className={styles.panelTitle}>Preview</h3>
              <p className={styles.panelDesc}>A live view of your profile, including unsaved edits.</p>
            </div>
            <article className={styles.previewCard}>
              <div className={styles.previewTop}>
                <span className={styles.previewAvatar}>
                    {profileImage ? <img src={profileImage} alt="" /> : <UserRound aria-hidden="true" />}
                  </span>
                <div>
                    <h4 className={styles.previewName}>{name || "Your name"}</h4>
                  <p className={styles.previewMeta}>
                    <Globe aria-hidden="true" />
                    {timezone || "Time zone not set"}
                  </p>
                </div>
              </div>
              <p className={shortBio ? styles.previewLead : styles.previewEmpty}>{shortBio || "Your short introduction appears here."}</p>
              <p className={biography ? styles.previewBio : styles.previewEmpty}>{biography || "Your biography appears here."}</p>
              {specializations.length > 0 && (
                <div className={styles.chips}>
                  {specializations.map((s) => (
                    <span key={s} className={styles.chip}>
                      {s}
                    </span>
                  ))}
                </div>
              )}
              {languages.length > 0 && (
                <p className={styles.previewMeta}>
                  <Languages aria-hidden="true" />
                  {languages.join(", ")}
                </p>
              )}
              {philosophy && <p className={styles.previewBio}>{philosophy}</p>}
              {qualifications && <p className={styles.previewMeta}>{qualifications}</p>}
              {certifications && <p className={styles.previewMeta}>{certifications}</p>}
            </article>
          </section>

          {/* Save bar */}
          {dirty && (
            <div className={styles.saveBar} role="region" aria-label="Unsaved changes">
              <span className={styles.saveText}>
                <span className={styles.dot} aria-hidden="true" />
                Unsaved changes
              </span>
              <button type="button" className={styles.ghostBtn} onClick={handleDiscard} disabled={saving}>
                <RotateCcw aria-hidden="true" />
                Discard
              </button>
              <button type="submit" form={formId} className={styles.primaryBtn} disabled={saving}>
                {saving ? <Loader2 className={styles.spin} aria-hidden="true" /> : <Save aria-hidden="true" />}
                {saving ? "Saving..." : "Save profile"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className={`${styles.toast} ${toast.type === "error" ? styles.toastError : styles.toastSuccess}`} role={toast.type === "error" ? "alert" : "status"}>
          {toast.type === "error" ? <AlertCircle aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
          <span>{toast.text}</span>
          <button type="button" className={styles.toastClose} onClick={() => setToast(null)} aria-label="Dismiss">
            <X aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Footer scene */}
      <svg className={styles.footerScene} viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
        <path className={styles.hillBack} d="M0 70C220 40 440 68 680 56S1020 40 1200 64V120H0Z" />
        <path className={styles.hillFront} d="M0 94C260 74 500 92 760 84S1060 74 1200 90V120H0Z" />
        <g transform="translate(0 96)">
          <g className={styles.waveA}>
            <path className={styles.waveAShape} d="M0 12Q150 0 300 12T600 12T900 12T1200 12T1500 12T1800 12T2100 12T2400 12V30H0Z" />
          </g>
        </g>
        {[
          { x: 90, cls: styles.reedA },
          { x: 118, cls: styles.reedB },
          { x: 1090, cls: styles.reedC },
        ].map((r) => (
          <g key={r.x} transform={`translate(${r.x} 118)`}>
            <g className={`${styles.reed} ${r.cls}`}>
              <path className={styles.reedStem} d="M0 0C-3-26 2-46 6-64" />
              <ellipse className={styles.reedHead} cx="6" cy="-70" rx="3.5" ry="9" />
            </g>
          </g>
        ))}
        <ellipse className={styles.rockDark} cx="980" cy="118" rx="24" ry="8" />
        <ellipse className={styles.rock} cx="974" cy="115" rx="17" ry="6" />
      </svg>
    </div>
  );
}