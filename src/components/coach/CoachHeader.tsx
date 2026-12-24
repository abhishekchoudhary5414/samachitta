"use client";

import type { ComponentType } from "react";
import {
  Bell,
  BookOpen,
  CalendarClock,
  Leaf,
  LayoutDashboard,
  MessageCircle,
  NotebookPen,
  UserRound,
  Users,
  type LucideProps,
} from "lucide-react";
import type { CoachTab } from "./CoachSidebar";
import styles from "./CoachHeader.module.css";

const TAB_META: Record<
  CoachTab,
  { title: string; Icon: ComponentType<LucideProps> }
> = {
  overview: { title: "Coach Overview", Icon: LayoutDashboard },
  students: { title: "My Assigned Students", Icon: Users },
  messages: { title: "Messages", Icon: MessageCircle },
  availability: { title: "Availability", Icon: CalendarClock },
  courses: { title: "My Assigned Courses", Icon: BookOpen },
  notes: { title: "Private Session Notes", Icon: NotebookPen },
  profile: { title: "My Profile", Icon: UserRound },
};

interface CoachHeaderProps {
  activeTab: CoachTab;
  userName: string;
  designation?: string;
  notificationCount?: number;
  onNotificationClick?: () => void;
}

export default function CoachHeader({
  activeTab,
  userName,
  designation,
  notificationCount = 0,
  onNotificationClick,
}: CoachHeaderProps) {
  const { title, Icon } = TAB_META[activeTab];
  const hasNotifications = notificationCount > 0;
  const badge = notificationCount > 99 ? "99+" : notificationCount;

  return (
    <header className={styles.header}>
      {/* Decorative nature scene */}
      <svg
        className={styles.scene}
        viewBox="0 0 1200 160"
        preserveAspectRatio="xMaxYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        {/* Sun */}
        <g className={styles.sun}>
          <circle className={styles.sunGlow} cx="930" cy="48" r="46" />
          <circle className={styles.sunCore} cx="930" cy="48" r="22" />
        </g>

        {/* Clouds */}
        <g className={`${styles.cloud} ${styles.cloudSlow}`}>
          <path
            className={styles.cloudShade}
            d="M640 62h150a22 22 0 0 0 0-44 30 30 0 0 0-56-8 26 26 0 0 0-44 14 19 19 0 0 0-50 38z"
          />
          <path
            className={styles.cloudBody}
            d="M646 56h138a18 18 0 0 0 0-36 26 26 0 0 0-48-6 22 22 0 0 0-38 12 16 16 0 0 0-52 30z"
          />
        </g>
        <g className={`${styles.cloud} ${styles.cloudFast}`}>
          <path
            className={styles.cloudBody}
            d="M1030 40h90a14 14 0 0 0 0-28 20 20 0 0 0-36-4 16 16 0 0 0-28 10 11 11 0 0 0-26 22z"
          />
        </g>

        {/* Hills */}
        <path
          className={styles.hillBack}
          d="M0 118C180 84 340 104 520 96S900 66 1200 100V160H0Z"
        />
        <path
          className={styles.hillFront}
          d="M0 134C220 108 400 126 640 118S1010 100 1200 126V160H0Z"
        />

        {/* Water */}
        <g transform="translate(0 132)">
          <g className={styles.waveFar}>
            <path
              className={styles.waveFarShape}
              d="M0 14Q150 0 300 14T600 14T900 14T1200 14T1500 14T1800 14T2100 14T2400 14V40H0Z"
            />
          </g>
          <g className={styles.waveNear}>
            <path
              className={styles.waveNearShape}
              d="M0 20Q150 8 300 20T600 20T900 20T1200 20T1500 20T1800 20T2100 20T2400 20V40H0Z"
            />
          </g>
        </g>

        {/* Stones */}
        <g>
          <ellipse className={styles.rockDark} cx="1118" cy="146" rx="22" ry="9" />
          <ellipse className={styles.rock} cx="1112" cy="143" rx="16" ry="7" />
        </g>

        {/* Lotus */}
        <g transform="translate(1040 140)">
          <g className={styles.lotus}>
            <path className={styles.petalSide} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(-58)" />
            <path className={styles.petalSide} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(58)" />
            <path className={styles.petalMid} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(-30)" />
            <path className={styles.petalMid} d="M0 0C-12-12-10-28 0-36 8-26 10-12 0 0Z" transform="rotate(30)" />
            <path className={styles.petalCenter} d="M0 0C-10-12-8-30 0-40 8-30 10-12 0 0Z" />
          </g>
          <ellipse className={styles.ripple} cx="0" cy="2" rx="30" ry="5" />
          <ellipse className={`${styles.ripple} ${styles.rippleDelay}`} cx="0" cy="2" rx="30" ry="5" />
        </g>

        {/* Drifting leaves */}
        <path
          className={`${styles.leaf} ${styles.leafOne}`}
          d="M0 0C6-8 16-8 22 0 16 8 6 8 0 0Z"
        />
        <path
          className={`${styles.leaf} ${styles.leafTwo}`}
          d="M0 0C6-8 16-8 22 0 16 8 6 8 0 0Z"
        />
        <path
          className={`${styles.leaf} ${styles.leafThree}`}
          d="M0 0C6-8 16-8 22 0 16 8 6 8 0 0Z"
        />
      </svg>

      <div className={styles.content}>
        <span className={styles.iconWrap}>
          <Icon className={styles.tabIcon} aria-hidden="true" />
        </span>

        <div className={styles.text}>
          <h1 className={styles.title}>{title}</h1>
          <p className={styles.subtitle}>
            <span>Welcome back, {userName}</span>
            {designation && (
              <span className={styles.chip}>
                <Leaf className={styles.chipIcon} aria-hidden="true" />
                {designation}
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          className={styles.bell}
          onClick={onNotificationClick}
          aria-label={
            hasNotifications
              ? `Notifications, ${notificationCount} unread`
              : "Notifications"
          }
        >
          <Bell className={styles.bellIcon} aria-hidden="true" />
          {hasNotifications && <span className={styles.badge}>{badge}</span>}
        </button>
      </div>
    </header>
  );
}