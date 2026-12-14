import { ArrowRight, BookOpen, Calendar, CreditCard } from "lucide-react";
import type { CustomerTab } from "./../CustomerSidebar";
import styles from "./CustomerOverview.module.css";

export default function CustomerOverview({
  enrollmentsCount,
  bookingsCount,
  ordersCount,
  onSelectTab,
}: {
  enrollmentsCount: number;
  bookingsCount: number;
  ordersCount: number;
  onSelectTab?: (tab: CustomerTab) => void;
}) {
  const stats = [
    {
      tab: "courses" as const,
      label: "Enrolled Courses",
      count: enrollmentsCount,
      hint: enrollmentsCount
        ? "Your meditation and manifestation lessons"
        : "Your first course is waiting for you",
      action: "View courses",
      icon: BookOpen,
    },
    {
      tab: "bookings" as const,
      label: "Booked Sessions",
      count: bookingsCount,
      hint: bookingsCount
        ? "Time set aside for calm and clarity"
        : "No sessions booked yet",
      action: "View bookings",
      icon: Calendar,
    },
    {
      tab: "orders" as const,
      label: "Completed Orders",
      count: ordersCount,
      hint: ordersCount
        ? "Your investment in personal growth"
        : "No completed orders yet",
      action: "View orders",
      icon: CreditCard,
    },
  ];

  return (
    <section className={styles.panel} aria-labelledby="overview-heading">
      <h2 id="overview-heading" className={styles.heading}>
        Your Mindfulness Journey at a Glance
      </h2>
      <p className={styles.lead}>
        Every mindful step counts. Breathe, reflect and keep growing toward the
        life you envision.
      </p>

      <ul className={styles.grid}>
        {stats.map(({ tab, label, count, hint, action, icon: Icon }) => {
          const content = (
            <>
              <svg
                className={styles.art}
                viewBox="0 0 100 100"
                fill="none"
                stroke="currentColor"
                aria-hidden="true"
                focusable="false"
              >
                {[18, 30, 42].map((radius) => (
                  <circle key={radius} cx="50" cy="50" r={radius} />
                ))}
                {[0, 45, 90, 135].map((angle) => (
                  <ellipse key={angle} cx="50" cy="50" rx="48" ry="14" transform={`rotate(${angle} 50 50)`} />
                ))}
              </svg>

              <span className={styles.icon}>
                <Icon size={20} aria-hidden="true" />
              </span>
              <span className={styles.label}>{label}</span>
              <strong className={styles.count}>{count}</strong>
              <span className={styles.hint}>{hint}</span>
              {onSelectTab && (
                <span className={styles.action}>
                  {action}
                  <ArrowRight size={15} className={styles.arrow} aria-hidden="true" />
                </span>
              )}
            </>
          );

          return (
            <li key={tab} className={styles.cell}>
              {onSelectTab ? (
                <button
                  type="button"
                  className={`${styles.card} ${styles.clickable}`}
                  onClick={() => onSelectTab(tab)}
                >
                  {content}
                </button>
              ) : (
                <div className={styles.card}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}