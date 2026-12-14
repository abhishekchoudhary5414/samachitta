"use client";

import { useId, useState, type ReactNode } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import styles from "./DataTable.module.css";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  exportValue?: (row: T) => string | number;
  render: (row: T) => ReactNode;
}

const ALL_ROWS = -1;

/* ---------- Export helpers ---------- */

function downloadFile(content: string, type: string, name: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

/** Quotes a CSV cell and neutralizes spreadsheet formulas in text values. */
function csvCell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

function escapeHtml(value: string | number): string {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Faint line art for the empty state. */
function EmptyArt() {
  return (
    <svg
      className={styles.emptyArt}
      viewBox="0 0 80 80"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="40" cy="40" r="38" strokeDasharray="2 5" />
      <circle cx="40" cy="40" r="28" />
      <circle cx="40" cy="40" r="18" />
      <circle cx="40" cy="40" r="3" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function DataTable<T extends { id: string }>({
  title,
  filename,
  data,
  columns,
}: {
  title: string;
  filename: string;
  data: T[];
  columns: DataTableColumn<T>[];
}) {
  const headingId = useId();
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(1);

  const total = data.length;
  const effectiveSize = pageSize === ALL_ROWS ? Math.max(total, 1) : pageSize;
  const totalPages = Math.max(1, Math.ceil(total / effectiveSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * effectiveSize;
  const visibleRows = data.slice(startIdx, startIdx + effectiveSize);
  const rangeStart = total === 0 ? 0 : startIdx + 1;
  const rangeEnd = Math.min(startIdx + effectiveSize, total);

  const exportableCols = columns.filter((c) => c.exportValue);

  const downloadCsv = () => {
    const headerRow = exportableCols.map((c) => csvCell(c.header)).join(",");
    const rows = data.map((row) =>
      exportableCols.map((c) => csvCell(c.exportValue!(row))).join(",")
    );
    // The BOM lets Excel read UTF-8 (accents, symbols) correctly.
    downloadFile(
      `\uFEFF${[headerRow, ...rows].join("\r\n")}`,
      "text/csv;charset=utf-8;",
      `${filename}.csv`
    );
  };

  const downloadSheet = () => {
    const ths = exportableCols
      .map((c) => `<th>${escapeHtml(c.header)}</th>`)
      .join("");
    const trs = data
      .map(
        (row) =>
          `<tr>${exportableCols
            .map((c) => `<td>${escapeHtml(c.exportValue!(row))}</td>`)
            .join("")}</tr>`
      )
      .join("");
    const html = `<html><head><meta charset="UTF-8"></head><body><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></body></html>`;
    downloadFile(html, "application/vnd.ms-excel", `${filename}.xls`);
  };

  return (
    <section className={styles.wrap} aria-labelledby={headingId}>
      <div className={styles.toolbar}>
        <h2 id={headingId} className={styles.title}>
          {title}
        </h2>
        <div className={styles.actions}>
          <select
            aria-label="Rows per page"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className={styles.select}
          >
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
            <option value={ALL_ROWS}>All ({total})</option>
          </select>

          {exportableCols.length > 0 && (
            <>
              <button
                type="button"
                onClick={downloadCsv}
                className={styles.exportBtn}
                aria-label="Download CSV file"
              >
                <Download size={14} aria-hidden="true" />
                CSV
              </button>
              <button
                type="button"
                onClick={downloadSheet}
                className={styles.exportBtn}
                aria-label="Download Sheet file"
              >
                <FileSpreadsheet size={14} aria-hidden="true" />
                Sheet
              </button>
            </>
          )}
        </div>
      </div>

      {/* Focusable so keyboard users can scroll wide tables */}
      <div
        className={styles.tableWrap}
        role="region"
        aria-labelledby={headingId}
        tabIndex={0}
      >
        {/* Explicit roles keep table semantics when rows stack on mobile */}
        <table className={styles.table} role="table">
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((col) => (
                <th key={col.key} scope="col" role="columnheader">
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            key={`${safePage}-${effectiveSize}`}
            className={styles.body}
            role="rowgroup"
          >
            {visibleRows.length === 0 ? (
              <tr role="row" className={styles.emptyRow}>
                <td colSpan={columns.length} className={styles.empty} role="cell">
                  <EmptyArt />
                  No records found.
                </td>
              </tr>
            ) : (
              visibleRows.map((row) => (
                <tr key={row.id} role="row">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      data-label={col.header || undefined}
                      role="cell"
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className={styles.footer}>
        <span aria-live="polite">
          Showing {rangeStart}–{rangeEnd} of {total}
        </span>
        <nav className={styles.pager} aria-label="Table pagination">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => p - 1)}
            className={styles.pageBtn}
            aria-label="Previous page"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <span>
            Page {safePage} of {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className={styles.pageBtn}
            aria-label="Next page"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </section>
  );
}