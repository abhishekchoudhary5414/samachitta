import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  CircleCheck,
  CircleDot,
  CircleX,
  Hourglass,
} from "lucide-react";
import styles from "./CustomerOrders.module.css";

export interface CustomerOrderItem {
  id: string;
  courseTitle: string;
  amountUsd: number;
  currency: string;
  status: string;
  createdAt: string;
}

const COLUMNS = ["Item", "Amount", "Status", "Date"];

/* Negative words are tested first: "unpaid" also contains "paid" */
function getStatusStyle(status: string) {
  const value = status.toLowerCase();
  if (/cancel|fail|declin|refund/.test(value)) {
    return { tone: "problem", Icon: CircleX };
  }
  if (/pending|processing|unpaid|incomplete/.test(value)) {
    return { tone: "pending", Icon: Hourglass };
  }
  if (/paid|complete|success/.test(value)) {
    return { tone: "success", Icon: CircleCheck };
  }
  return { tone: "neutral", Icon: CircleDot };
}

function OrderRow({ order }: { order: CustomerOrderItem }) {
  const { tone, Icon } = getStatusStyle(order.status);

  return (
    <tr className={styles.row} role="row">
      <th scope="row" className={styles.item} role="rowheader">
        {order.courseTitle}
      </th>
      <td className={styles.cell} data-label="Amount" role="cell">
        <span className={styles.amount}>{new Intl.NumberFormat(undefined, { style: "currency", currency: order.currency || "USD" }).format(order.amountUsd / 100)}</span>
      </td>
      <td className={styles.cell} data-label="Status" role="cell">
        <span className={styles.status} data-tone={tone}>
          <Icon size={14} aria-hidden="true" />
          {order.status}
        </span>
      </td>
      <td className={styles.cell} data-label="Date" role="cell">
        <span className={styles.date}>
          <Calendar size={15} aria-hidden="true" />
          {order.createdAt}
        </span>
      </td>
    </tr>
  );
}

function BloomArt() {
  return (
    <svg
      className={styles.art}
      viewBox="0 0 240 120"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M120 112V68M120 98c-18 0-30-8-34-22 18 0 30 8 34 22Zm0-10c16 0 28-8 32-22-16 0-28 8-32 22Z" />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <path key={angle} d="M120 44c-9-9-9-23 0-32 9 9 9 23 0 32Z" transform={`rotate(${angle} 120 44)`} />
      ))}
      <circle cx="120" cy="44" r="42" strokeDasharray="1 7" />
      <path d="M40 112h160" />
    </svg>
  );
}

export default function CustomerOrders({
  orders,
}: {
  orders: CustomerOrderItem[];
}) {
  const isEmpty = orders.length === 0;

  return (
    <section className={styles.panel} aria-labelledby="orders-heading">
      <div className={styles.intro}>
        <div>
          <h2 id="orders-heading" className={styles.heading}>
            Your Course Orders
          </h2>
          <p className={styles.lead}>
            Every order is a step in your meditation, manifestation and personal
            growth journey.
          </p>
        </div>
        {!isEmpty && (
          <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
            Discover More Courses
            <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
          </Link>
        )}
      </div>

      {isEmpty ? (
        <div className={styles.empty}>
          <BloomArt />
          <h3 className={styles.emptyTitle}>Plant your first seed</h3>
          <p className={styles.emptyText}>
            No orders found yet. Choose a guided course and start making room
            for calm, clarity and intention.
          </p>
          <Link href="/courses" className={`btnPrimary ${styles.cta}`}>
            Explore Our Courses
            <ArrowRight size={16} className={styles.arrow} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          {/* Explicit roles keep table semantics when rows restack as cards */}
          <table className={styles.table} role="table" aria-labelledby="orders-heading">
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
              {orders.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}