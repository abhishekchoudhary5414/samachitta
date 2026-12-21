import { GA4_METRIC_REGISTRY } from "./metrics";
import { GA4_DIMENSION_REGISTRY } from "./dimensions";

export function validateGa4MetricName(name: string) {
  return Boolean(GA4_METRIC_REGISTRY[name] || name.startsWith("customEvent:") || name.startsWith("customMetric:"));
}

export function validateGa4DimensionName(name: string) {
  return Boolean(GA4_DIMENSION_REGISTRY[name] || name.startsWith("customEvent:") || name.startsWith("customUser:"));
}

export function validateGa4ReportFields(metricNames: string[], dimensionNames: string[] = []) {
  const invalidMetrics = metricNames.filter((name) => !validateGa4MetricName(name));
  const invalidDimensions = dimensionNames.filter((name) => !validateGa4DimensionName(name));
  return { valid: invalidMetrics.length === 0 && invalidDimensions.length === 0, invalidMetrics, invalidDimensions };
}

export function safeDivide(numerator: number, denominator: number) {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator === 0) return 0;
  return numerator / denominator;
}

export function formatPercentage(value: number) {
  if (!Number.isFinite(value)) return "0.0%";
  return `${(value * 100).toFixed(1)}%`;
}
