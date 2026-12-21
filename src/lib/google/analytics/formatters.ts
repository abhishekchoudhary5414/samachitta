export function safeFinite(value: unknown, fallback = 0) {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : fallback;
}

export function safeDivide(numerator: number, denominator: number) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return 0;
  return numerator / denominator;
}

export function formatPercentage(value: number) {
  return `${safeFinite(value) * 100}`.includes("NaN") ? "0.0%" : `${(safeFinite(value) * 100).toFixed(1)}%`;
}

export function formatDuration(seconds: number) {
  const safeSeconds = Math.max(0, safeFinite(seconds));
  if (safeSeconds < 60) return `${safeSeconds.toFixed(1)} sec`;
  if (safeSeconds < 3600) return `${(safeSeconds / 60).toFixed(1)} min`;
  return `${(safeSeconds / 3600).toFixed(1)} hr`;
}

export function formatCurrency(value: number, currency = "") {
  const safeValue = safeFinite(value);
  return `${currency ? `${currency} ` : ""}${safeValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}
