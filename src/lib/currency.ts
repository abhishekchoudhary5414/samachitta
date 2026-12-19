export const CURRENCY_OPTIONS = [
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "INR", label: "Indian Rupee", symbol: "₹" },
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
] as const;

export type CurrencyCode = (typeof CURRENCY_OPTIONS)[number]["code"];

export function isCurrencyCode(value: unknown): value is CurrencyCode {
  return typeof value === "string" && CURRENCY_OPTIONS.some((item) => item.code === value);
}

export async function getUsdExchangeRate(currency: CurrencyCode): Promise<number> {
  if (currency === "USD") return 1;

  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    next: { revalidate: 3600 },
  });
  if (!response.ok) throw new Error("Unable to load current exchange rates.");

  const data = (await response.json()) as {
    result?: string;
    rates?: Record<string, number>;
  };
  const rate = data.result === "success" ? data.rates?.[currency] : undefined;
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) {
    throw new Error(`Exchange rate unavailable for ${currency}.`);
  }
  return rate;
}

export function convertUsdCents(amountUsdCents: number, exchangeRate: number): number {
  return Math.round(amountUsdCents * exchangeRate);
}

export function formatCurrencyCents(amountCents: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amountCents / 100);
}
