import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

const SUPPORTED_CURRENCIES = new Set([
  "USD",
  "INR",
  "EUR",
  "GBP",
  "AUD",
  "CAD",
  "SGD",
  "AED",
]);

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = (await request.json()) as { target?: unknown; sources?: unknown };
    const target = typeof body.target === "string" ? body.target.toUpperCase() : "";

    if (!SUPPORTED_CURRENCIES.has(target)) {
      return NextResponse.json({ error: "Invalid target currency." }, { status: 400 });
    }

    if (!Array.isArray(body.sources)) {
      return NextResponse.json({ error: "Invalid source currencies." }, { status: 400 });
    }

    const sources = Array.from(new Set(
      body.sources
        .filter((code): code is string => typeof code === "string")
        .map((code) => code.toUpperCase())
        .filter((code) => SUPPORTED_CURRENCIES.has(code))
    )) as string[];

    if (!sources.length) {
      return NextResponse.json({
        rates: {},
        expiresAt: Date.now() + 60 * 60 * 1000,
      });
    }

    const response = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
    });

    if (!response.ok) {
      throw new Error("Unable to load current exchange rates.");
    }

    const data = (await response.json()) as {
      result?: string;
      rates?: Record<string, number>;
    };

    if (data.result !== "success" || !data.rates) {
      throw new Error("Unable to load current exchange rates.");
    }

    const usdToTarget = target === "USD" ? 1 : data.rates[target];
    if (!isValidRate(usdToTarget)) {
      throw new Error(`Exchange rate unavailable for ${target}.`);
    }

    const rates: Record<string, number> = {};

    for (const source of sources) {
      if (source === target) {
        rates[source] = 1;
        continue;
      }

      const usdToSource = source === "USD" ? 1 : data.rates[source];
      if (!isValidRate(usdToSource)) {
        continue;
      }

      // Exchange rates are expressed against USD: source -> target = targetRate / sourceRate.
      rates[source] = usdToTarget / usdToSource;
    }

    return NextResponse.json({
      rates,
      expiresAt: Date.now() + 60 * 60 * 1000,
    });
  } catch (error) {
    console.error("POST /api/admin/orders/convert error:", error);
    return NextResponse.json(
      { error: "Could not fetch exchange rates." },
      { status: 502 }
    );
  }
}

function isValidRate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}
