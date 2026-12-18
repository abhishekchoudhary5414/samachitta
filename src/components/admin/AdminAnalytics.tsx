"use client";

import React, { useEffect, useState } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { BarChart3 } from "lucide-react";
import styles from "./AdminAnalytics.module.css";

interface AnalyticsData {
  kpis: {
    totalVisitors: number;
    uniqueVisitors: number;
    activeVisitors: number;
    totalSessions: number;
    totalPageViews: number;
    totalClicks: number;
    returningVisitors: number;
    totalEnrollments: number;
    conversionRate: number;
    totalOrders: number;
    totalRevenueUsd: number;
  };
  trafficOverTime: Array<{ date: string; views: number; clicks: number }>;
  deviceDistribution: Array<{ name: string; value: number }>;
  topPages: Array<{ page: string; views: number }>;
  recentVisitors: Array<{
    visitorId: string;
    deviceCategory: string | null;
    browser: string | null;
    totalSessions: number;
    totalPageViews: number;
    totalClicks: number;
    lastVisitAt: string;
  }>;
}

const CHART_COLORS = [
  "var(--primary)",
  "var(--secondary)",
  "var(--accent)",
  "var(--text-muted)",
];

export default function AdminAnalytics() {
  const [range, setRange] = useState("all");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch(`/api/admin/analytics/overview?range=${range}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [range]);

  return (
    <section className={styles.section} aria-labelledby="analytics-heading">
      <div className={styles.headerRow}>
        <div className={styles.titleWrap}>
          <BarChart3 size={22} className={styles.icon} />
          <h2 id="analytics-heading" className={styles.heading}>
            Website &amp; Course Analytics
          </h2>
        </div>

        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          className={styles.select}
          aria-label="Date range"
        >
          <option value="all">All Time</option>
          <option value="today">Today</option>
          <option value="7d">Last 7 Days</option>
          <option value="30d">Last 30 Days</option>
          <option value="90d">Last 90 Days</option>
        </select>
      </div>

      {loading ? (
        <p className={styles.muted}>Loading analytics...</p>
      ) : !data ? (
        <p className={styles.muted}>Unable to load analytics data.</p>
      ) : (
        <>
          <div className={styles.kpiGrid}>
            <div className={styles.kpiCard}>
              <span>Unique Visitors</span>
              <strong>{data.kpis.uniqueVisitors}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Active Now (5m)</span>
              <strong>{data.kpis.activeVisitors}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Page Views</span>
              <strong>{data.kpis.totalPageViews}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Tracked Clicks</span>
              <strong>{data.kpis.totalClicks}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Enrollments</span>
              <strong>{data.kpis.totalEnrollments}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Conversion Rate</span>
              <strong>{data.kpis.conversionRate}%</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Paid Orders</span>
              <strong>{data.kpis.totalOrders}</strong>
            </div>
            <div className={styles.kpiCard}>
              <span>Revenue</span>
              <strong>${data.kpis.totalRevenueUsd}</strong>
            </div>
          </div>

          <div className={styles.chartsGrid}>
            <div className={styles.chartCard}>
              <h3>Traffic Over Time</h3>
              {data.trafficOverTime.length === 0 ? (
                <p className={styles.muted}>No traffic recorded in this period.</p>
              ) : (
                <div className={styles.chartBox}>
                  <ResponsiveContainer width="100%" height={240}>
                    <AreaChart data={data.trafficOverTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis dataKey="date" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis stroke="var(--text-muted)" fontSize={12} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="views"
                        stroke="var(--primary)"
                        fill="var(--primary-soft)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className={styles.chartCard}>
              <h3>Top Visited Pages</h3>
              {data.topPages.length === 0 ? (
                <p className={styles.muted}>No page views recorded yet.</p>
              ) : (
                <div className={styles.chartBox}>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={data.topPages} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis type="number" stroke="var(--text-muted)" fontSize={12} />
                      <YAxis
                        dataKey="page"
                        type="category"
                        width={120}
                        stroke="var(--text-muted)"
                        fontSize={11}
                      />
                      <Tooltip />
                      <Bar dataKey="views" fill="var(--primary)" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className={styles.chartCard}>
              <h3>Device Distribution</h3>
              {data.deviceDistribution.length === 0 ? (
                <p className={styles.muted}>No device data yet.</p>
              ) : (
                <div className={styles.chartBox}>
                  <ResponsiveContainer width="100%" height={240}>
                    <PieChart>
                      <Pie
                        data={data.deviceDistribution}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={80}
                      >
                        {data.deviceDistribution.map((_, idx) => (
                          <Cell
                            key={idx}
                            fill={CHART_COLORS[idx % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          <div className={styles.tableCard}>
            <h3>Recent Visitors</h3>
            {data.recentVisitors.length === 0 ? (
              <p className={styles.muted}>No visitors recorded yet.</p>
            ) : (
              <div className={styles.tableWrap}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Visitor ID</th>
                      <th>Device</th>
                      <th>Browser</th>
                      <th>Sessions</th>
                      <th>Page Views</th>
                      <th>Clicks</th>
                      <th>Last Visit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.recentVisitors.map((v) => (
                      <tr key={v.visitorId}>
                        <td>
                          <code>{v.visitorId.slice(0, 16)}...</code>
                        </td>
                        <td>{v.deviceCategory || "Desktop"}</td>
                        <td>{v.browser || "Unknown"}</td>
                        <td>{v.totalSessions}</td>
                        <td>{v.totalPageViews}</td>
                        <td>{v.totalClicks}</td>
                        <td>{new Date(v.lastVisitAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
