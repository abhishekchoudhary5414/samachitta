import { Calendar, Globe, Mail, User } from "lucide-react";
import styles from "./CustomerProfile.module.css";

function getInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => Array.from(word)[0].toUpperCase()).join("");
}

export default function CustomerProfile({
  user,
}: {
  user: {
    name: string;
    email: string;
    timezone: string;
    dob?: Date | string | null;
    gender?: string | null;
  };
}) {
  const initials = getInitials(user.name);
  const formattedDob = user.dob
    ? new Date(user.dob).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "Not set";
  const details = [
    { label: "Name", value: user.name, icon: User },
    { label: "Email", value: user.email, icon: Mail },
    { label: "Date of Birth", value: formattedDob, icon: Calendar },
    { label: "Gender", value: user.gender || "Not set", icon: User },
    { label: "Timezone", value: user.timezone, icon: Globe },
  ];

  return (
    <section className={styles.panel} aria-labelledby="profile-heading">
      <h2 id="profile-heading" className={styles.heading}>
        Your Mindful Profile
      </h2>
      <p className={styles.lead}>
        The details behind your meditation and manifestation journey, all in one
        calm place.
      </p>

      <div className={styles.card}>
        <div className={styles.identity}>
          <svg
            className={styles.art}
            viewBox="0 0 200 200"
            fill="none"
            stroke="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="100" cy="100" r="62" />
            <circle cx="100" cy="100" r="78" strokeDasharray="1 7" strokeLinecap="round" />
            {[0, 30, 60, 90, 120, 150].map((angle) => (
              <ellipse key={angle} cx="100" cy="100" rx="96" ry="34" transform={`rotate(${angle} 100 100)`} />
            ))}
          </svg>
          <span className={styles.avatar} aria-hidden="true">
            {initials || <User size={32} />}
          </span>
          <p className={styles.name}>{user.name}</p>
          <p className={styles.motto}>Breathe. Believe. Become.</p>
        </div>

        <dl className={styles.details}>
          {details.map(({ label, value, icon: Icon }) => (
            <div key={label} className={styles.detail}>
              <dt className={styles.term}>
                <span className={styles.icon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                {label}
              </dt>
              <dd className={styles.value}>{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}