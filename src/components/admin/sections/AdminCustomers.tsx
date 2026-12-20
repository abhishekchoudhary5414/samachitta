import { Flower2, GraduationCap, Mail, ShoppingBag, UserCheck, Users } from "lucide-react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminCustomers.module.css";

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  status: string;
  enrollmentsCount: number;
  ordersCount: number;
}

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const PETAL_ANGLES = [-60, -30, 0, 30, 60];
const PETAL_PATH = "M0 0 C-14 -18 -14 -44 0 -64 C14 -44 14 -18 0 0Z";

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

const isActive = (status: string) => status.toLowerCase() === "active";

function SkyScene() {
  return (
    <svg
      className={styles.skySvg}
      viewBox="0 0 1200 360"
      preserveAspectRatio="xMidYMin slice"
      focusable="false"
    >
      <g transform="translate(1010 120)">
        <g className={styles.rays}>
          {RAY_ANGLES.map((angle) => (
            <line
              key={angle}
              x1="0"
              y1="-66"
              x2="0"
              y2="-90"
              transform={`rotate(${angle})`}
              className={styles.ray}
            />
          ))}
        </g>
        <circle r="70" className={styles.sunGlow} />
        <circle r="44" className={styles.sun} />
      </g>

      <g transform="translate(150 150)">
        <circle r="96" className={styles.mandalaOuter} />
        <circle r="70" className={styles.mandalaInner} />
        <circle r="6" className={styles.mandalaDot} />
      </g>

      <g className={styles.cloudSlow}>
        <ellipse cx="380" cy="90" rx="70" ry="22" className={styles.cloud} />
        <ellipse cx="430" cy="76" rx="48" ry="22" className={styles.cloud} />
        <ellipse cx="335" cy="98" rx="44" ry="16" className={styles.cloudShade} />
      </g>
      <g className={styles.cloudFast}>
        <ellipse cx="760" cy="200" rx="58" ry="18" className={styles.cloud} />
        <ellipse cx="800" cy="188" rx="38" ry="18" className={styles.cloud} />
      </g>

      <circle cx="560" cy="40" r="4" className={styles.sparkle} />
      <circle cx="680" cy="110" r="3" className={styles.sparkleLate} />
      <circle cx="250" cy="40" r="3" className={styles.sparkleLate} />
    </svg>
  );
}

function GroundScene() {
  return (
    <>
      <svg
        className={styles.hillsSvg}
        viewBox="0 0 1200 200"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path
          className={styles.hillBack}
          d="M0 110 C160 40 300 40 460 100 C620 160 760 40 920 70 C1040 92 1120 70 1200 50 V200 H0Z"
        />
        <path
          className={styles.hillFront}
          d="M0 150 C180 110 320 120 500 150 C680 180 860 110 1040 130 C1120 140 1170 130 1200 124 V200 H0Z"
        />
        <path
          className={styles.water}
          d="M0 180 C200 170 400 190 600 180 C800 170 1000 190 1200 178 V200 H0Z"
        />
        <path className={styles.wave} d="M0 186 C150 180 300 192 450 186 S750 180 900 186 S1100 190 1200 184" />
      </svg>

      <svg
        className={styles.sceneSvg}
        viewBox="0 0 1200 220"
        preserveAspectRatio="xMidYMax meet"
        focusable="false"
      >
        <g transform="translate(120 0)">
          <rect x="-6" y="120" width="12" height="80" rx="4" className={styles.trunk} />
          <g className={styles.sway}>
            <circle cx="0" cy="100" r="40" className={styles.canopyDark} />
            <circle cx="-22" cy="122" r="28" className={styles.canopyLight} />
            <circle cx="24" cy="122" r="26" className={styles.canopyLight} />
          </g>
        </g>

        <g transform="translate(1080 20)">
          <rect x="-5" y="110" width="10" height="70" rx="4" className={styles.trunk} />
          <g className={styles.swayReverse}>
            <circle cx="0" cy="92" r="34" className={styles.canopyLight} />
            <circle cx="-18" cy="112" r="24" className={styles.canopyDark} />
          </g>
        </g>

        <ellipse cx="330" cy="204" rx="34" ry="12" className={styles.rock} />
        <ellipse cx="352" cy="210" rx="20" ry="8" className={styles.rockDark} />
        <ellipse cx="880" cy="206" rx="28" ry="10" className={styles.rock} />

        <g transform="translate(600 196)">
          <ellipse cx="0" cy="6" rx="150" ry="12" className={styles.pond} />
          <g className={styles.lotus}>
            {PETAL_ANGLES.map((angle) => (
              <path
                key={angle}
                d={PETAL_PATH}
                transform={`rotate(${angle})`}
                className={angle === 0 ? styles.petalCenter : styles.petal}
              />
            ))}
          </g>
          <circle cx="-90" cy="4" r="12" className={styles.pad} />
          <circle cx="96" cy="6" r="10" className={styles.pad} />
        </g>
      </svg>
    </>
  );
}

export default function AdminCustomers({
  customers,
}: {
  customers: AdminCustomerRow[];
}) {
  const stats = [
    { label: "Total Customers", value: customers.length, Icon: Users },
    {
      label: "Active Customers",
      value: customers.filter((c) => isActive(c.status)).length,
      Icon: UserCheck,
    },
    {
      label: "Enrollments",
      value: customers.reduce((sum, c) => sum + c.enrollmentsCount, 0),
      Icon: GraduationCap,
    },
    {
      label: "Orders",
      value: customers.reduce((sum, c) => sum + c.ordersCount, 0),
      Icon: ShoppingBag,
    },
  ];

  return (
    <section className={styles.panel}>
      <div className={styles.sky} aria-hidden="true">
        <SkyScene />
      </div>

      <div className={styles.content}>
        <header className={styles.header}>
          <span className={styles.eyebrow}>
            <Flower2 size={16} aria-hidden="true" />
            Mindful Community
          </span>
          <p className={styles.subtitle}>
            Everyone walking the path with you: their enrollments, orders and account status at a glance.
          </p>
        </header>

        <ul className={styles.stats}>
          {stats.map(({ label, value, Icon }) => (
            <li key={label} className={styles.stat}>
              <span className={styles.statIcon}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <span className={styles.statBody}>
                <strong className={styles.statValue}>{value}</strong>
                <span className={styles.statLabel}>{label}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className={styles.tableCard}>
          <DataTable
            title="Customer Management"
            filename="serena-customers"
            data={customers}
            columns={[
              {
                key: "name",
                header: "Name",
                exportValue: (u) => u.name,
                render: (u) => (
                  <span className={styles.person}>
                    <span className={styles.avatar}>{initials(u.name)}</span>
                    <span className={styles.personName}>{u.name}</span>
                  </span>
                ),
              },
              {
                key: "email",
                header: "Email",
                exportValue: (u) => u.email,
                render: (u) => (
                  <span className={styles.email}>
                    <Mail size={14} aria-hidden="true" />
                    {u.email}
                  </span>
                ),
              },
              {
                key: "enrollments",
                header: "Enrollments",
                exportValue: (u) => u.enrollmentsCount,
                render: (u) => (
                  <span className={styles.count}>
                    <GraduationCap size={14} aria-hidden="true" />
                    {u.enrollmentsCount}
                  </span>
                ),
              },
              {
                key: "orders",
                header: "Orders",
                exportValue: (u) => u.ordersCount,
                render: (u) => (
                  <span className={styles.count}>
                    <ShoppingBag size={14} aria-hidden="true" />
                    {u.ordersCount}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                exportValue: (u) => u.status,
                render: (u) => (
                  <span
                    className={`${styles.badge} ${isActive(u.status) ? styles.badgeActive : styles.badgeIdle}`}
                  >
                    <span className={styles.dot} />
                    {u.status}
                  </span>
                ),
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.ground} aria-hidden="true">
        <GroundScene />
      </div>
    </section>
  );
}