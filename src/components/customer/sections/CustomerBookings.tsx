import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CircleCheck,
  CircleDot,
  CircleX,
  Clock,
  Globe,
  Hourglass,
} from "lucide-react";
import styles from "./CustomerBookings.module.css";

export interface CustomerBookingItem {
  id: string;
  sessionName: string;
  scheduledDate: string;
  scheduledTime: string;
  timezone: string;
  meetingUrl?: string;
  status: string;
}

const COLUMNS = ["Session", "Date", "Time", "Timezone", "Google Meet", "Status"];

/* Matches common status words; anything else gets a neutral badge */
function getStatusStyle(status: string) {
  const value = status.toLowerCase();
  if (value.includes("cancel")) return { tone: "cancelled", Icon: CircleX };
  if (/pending|unconfirmed|incomplete/.test(value)) {
    return { tone: "pending", Icon: Hourglass };
  }
  if (value.includes("confirm") || value.includes("complete")) {
    return { tone: "confirmed", Icon: CircleCheck };
  }
  return { tone: "neutral", Icon: CircleDot };
}

function BookingRow({ booking }: { booking: CustomerBookingItem }) {
  const { tone, Icon } = getStatusStyle(booking.status);

  return (
    <tr className={styles.row} role="row">
      <th scope="row" className={styles.session} role="rowheader">
        {booking.sessionName}
      </th>
      <td className={styles.cell} data-label="Date" role="cell">
        <span className={styles.value}>
          <Calendar size={15} aria-hidden="true" />
          {booking.scheduledDate}
        </span>
      </td>
      <td className={styles.cell} data-label="Time" role="cell">
        <span className={styles.value}>
          <Clock size={15} aria-hidden="true" />
          {booking.scheduledTime}
        </span>
      </td>
      <td className={styles.cell} data-label="Timezone" role="cell">
        <span className={styles.value}>
          <Globe size={15} aria-hidden="true" />
          {booking.timezone}
        </span>
      </td>
      <td className={styles.cell} data-label="Google Meet" role="cell">
        {booking.meetingUrl ? (
          <a
            href={booking.meetingUrl}
            target="_blank"
            rel="noreferrer"
            className="btnSecondary"
            style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}
          >
            Join Meet
          </a>
        ) : (
          <span className={styles.value}>Pending</span>
        )}
      </td>
      <td className={styles.cell} data-label="Status" role="cell">
        <span className={styles.status} data-tone={tone}>
          <Icon size={14} aria-hidden="true" />
          {booking.status}
        </span>
      </td>
    </tr>
  );
}

function SunriseArt() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 240 110"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M86 78a34 34 0 0 1 68 0" />
      <path d="M68 78a52 52 0 0 1 104 0" strokeDasharray="1 7" />
      <path d="M120 30V14M82 44 71 32M158 44l11-12M60 66l-15-5M180 66l15-5" />
      <path d="M12 80q27-9 54 0t54 0 54 0 54 0M40 94q20-7 40 0t40 0 40 0 40 0" />
    </svg>
  );
}

export default function CustomerBookings({
  bookings,
}: {
  bookings: CustomerBookingItem[];
}) {
  const isEmpty = bookings.length === 0;

  return (
    <section className={styles.panel} aria-labelledby="bookings-heading">
      <div className={styles.intro}>
        <div>
          <h2 id="bookings-heading" className={styles.heading}>
            Your 1-on-1 Mindfulness Sessions
          </h2>
          <p className={styles.lead}>
            Personal guidance for your meditation practice, manifestation goals
            and inner growth.
          </p>
        </div>
        {!isEmpty && (
          <Link href="/book-session" className={`btnPrimary ${styles.cta}`}>
            Book Another Session
            <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
          </Link>
        )}
      </div>

      {isEmpty ? (
        <div className={styles.empty}>
          <SunriseArt />
          <h3 className={styles.emptyTitle}>Make space for yourself</h3>
          <p className={styles.emptyText}>
            No sessions booked yet. A private 1-on-1 session gives you time to
            slow down, set clear intentions and move forward with support.
          </p>
          <Link href="/book-session" className={`btnPrimary ${styles.cta}`}>
            Book a 1-on-1 Session
            <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          {/* Explicit roles keep table semantics when rows restack as cards */}
          <table className={styles.table} role="table" aria-labelledby="bookings-heading">
            <thead className={styles.head} role="rowgroup">
              <tr role="row">
                {COLUMNS.map((column) => (
                  <th key={column} scope="col" role="columnheader">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={styles.body} role="rowgroup">
              {bookings.map((booking) => (
                <BookingRow key={booking.id} booking={booking} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}