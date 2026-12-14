"use client";

import { useState, useMemo } from "react";
import DataTable from "@/components/common/DataTable";
import styles from "./AdminSection.module.css";

export interface AdminClickLogRow {
  id: string;
  channel: string;
  ipAddress: string;
  browser: string;
  pageUrl: string;
  clickedAt: string;
  clickedAtIso?: string;
}

export default function AdminClickLogs({
  clickLogs,
}: {
  clickLogs: AdminClickLogRow[];
}) {
  const [channelFilter, setChannelFilter] = useState("ALL");
  const [range, setRange] = useState<"ALL" | "1D" | "7D" | "30D" | "CUSTOM">("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const filtered = useMemo(() => {
    const now = Date.now();
    return clickLogs.filter((c) => {
      if (channelFilter !== "ALL" && c.channel !== channelFilter) return false;
      if (range === "ALL") return true;

      const ts = c.clickedAtIso ? Date.parse(c.clickedAtIso) : Date.parse(c.clickedAt);
      if (Number.isNaN(ts)) return true;

      if (range === "1D") return now - ts <= 24 * 60 * 60 * 1000;
      if (range === "7D") return now - ts <= 7 * 24 * 60 * 60 * 1000;
      if (range === "30D") return now - ts <= 30 * 24 * 60 * 60 * 1000;
      if (range === "CUSTOM") {
        const afterFrom = !fromDate || ts >= Date.parse(fromDate);
        const beforeTo =
          !toDate || ts <= Date.parse(toDate) + 24 * 60 * 60 * 1000 - 1;
        return afterFrom && beforeTo;
      }
      return true;
    });
  }, [clickLogs, channelFilter, range, fromDate, toDate]);

  const totalClicks = filtered.length;
  const whatsappCount = filtered.filter((c) => c.channel === "WHATSAPP").length;
  const emailCount = filtered.filter((c) => c.channel === "EMAIL").length;
  const uniqueIps = new Set(filtered.map((c) => c.ipAddress)).size;

  return (
    <>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span>Total Clicks</span>
          <strong>{totalClicks}</strong>
        </div>
        <div className={styles.statCard}>
          <span>WhatsApp Clicks</span>
          <strong>{whatsappCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Email Clicks</span>
          <strong>{emailCount}</strong>
        </div>
        <div className={styles.statCard}>
          <span>Unique IPs</span>
          <strong>{uniqueIps}</strong>
        </div>
      </div>

      <section className={styles.panel}>
        <div className={styles.smtpBar}>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter by channel"
            className={styles.input}
          >
            <option value="ALL">All Channels</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="EMAIL">Email</option>
          </select>

          <select
            value={range}
            onChange={(e) =>
              setRange(e.target.value as "ALL" | "1D" | "7D" | "30D" | "CUSTOM")
            }
            aria-label="Filter by date range"
            className={styles.input}
          >
            <option value="ALL">All Time</option>
            <option value="1D">Today (24h)</option>
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
            <option value="CUSTOM">Custom Date</option>
          </select>

          {range === "CUSTOM" && (
            <>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                aria-label="From date"
                className={styles.input}
              />
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                aria-label="To date"
                className={styles.input}
              />
            </>
          )}
        </div>

        <DataTable
          title="Floating WhatsApp & Email Click Logs"
          filename="serena-floating-clicks"
          data={filtered}
          columns={[
            {
              key: "channel",
              header: "Channel",
              exportValue: (c) => c.channel,
              render: (c) => c.channel,
            },
            {
              key: "ipAddress",
              header: "IP Address",
              exportValue: (c) => c.ipAddress,
              render: (c) => c.ipAddress,
            },
            {
              key: "browser",
              header: "Browser",
              exportValue: (c) => c.browser,
              render: (c) => c.browser.slice(0, 60),
            },
            {
              key: "pageUrl",
              header: "Page",
              exportValue: (c) => c.pageUrl,
              render: (c) => c.pageUrl,
            },
            {
              key: "clickedAt",
              header: "Date & Time (IST)",
              exportValue: (c) => c.clickedAt,
              render: (c) => c.clickedAt,
            },
          ]}
        />
      </section>
    </>
  );
}
