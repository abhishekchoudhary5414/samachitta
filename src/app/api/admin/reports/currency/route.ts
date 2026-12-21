import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { CURRENCY_OPTIONS, getUsdExchangeRate, isCurrencyCode, type CurrencyCode } from "@/lib/currency";
import { getRazorpayConfig } from "@/lib/payment";

export const dynamic = "force-dynamic";

function convertedMinorAmount(amountMinor: number, from: CurrencyCode, to: CurrencyCode, usdToFrom: number, usdToTo: number) {
  if (from === to) return amountMinor;
  if (!Number.isFinite(usdToFrom) || !Number.isFinite(usdToTo) || usdToFrom <= 0 || usdToTo <= 0) return 0;
  const usdAmount = amountMinor / 100 / usdToFrom;
  return Math.round(usdAmount * usdToTo * 100);
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const search = new URL(request.url).searchParams;
  const requested = (search.get("currency") || "USD").toUpperCase();
  const currency: CurrencyCode = isCurrencyCode(requested) ? requested : "USD";
  const range = search.get("range") || "30";
  const since = range === "all" ? new Date(0) : new Date(Date.now() - (range === "90" ? 90 : 30) * 86400000);

  const [paidOrders, courses] = await Promise.all([
    prisma.order.findMany({
      where: { status: "PAID", createdAt: { gte: since } },
      include: { payments: true, course: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.course.findMany({ where: { isPublished: true }, select: { priceUsd: true, discountPriceUsd: true } }),
  ]);

  const { keyId, keySecret, isConfigured } = getRazorpayConfig();
  const auth = isConfigured ? Buffer.from(`${keyId}:${keySecret}`).toString("base64") : null;

  const rates: Record<CurrencyCode, number> = { USD: 1, INR: 1, EUR: 1, GBP: 1 };
  for (const option of CURRENCY_OPTIONS) {
    try { rates[option.code] = await getUsdExchangeRate(option.code); } catch { rates[option.code] = 1; }
  }

  let gatewayVerifiedCount = 0;
  let paidRevenueMinor = 0;
  const monthlyMap = new Map<string, { month: string; revenueMinor: number; orders: number }>();
  const courseMap = new Map<string, { name: string; revenueMinor: number; orders: number }>();

  for (const order of paidOrders) {
    const payment = order.payments.find((item) => item.status === "PAID") || order.payments[0];
    if (!payment) continue;

    let amountMinor = payment.amountUsd;
    let sourceCurrency = payment.currency?.toUpperCase() || order.currency?.toUpperCase() || "USD";

    if (auth && payment.provider === "razorpay" && payment.providerTransactionId) {
      try {
        const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(payment.providerTransactionId)}`, {
          headers: { Authorization: `Basic ${auth}` },
          cache: "no-store",
          signal: AbortSignal.timeout(7000),
        });
        if (response.ok) {
          const gateway = await response.json() as { amount?: number; currency?: string; status?: string };
          if (gateway.status === "captured" && typeof gateway.amount === "number" && gateway.currency) {
            amountMinor = gateway.amount;
            sourceCurrency = gateway.currency.toUpperCase();
            gatewayVerifiedCount++;
          }
        }
      } catch {
        // Stored payment data remains the fallback. Never fabricate a transaction amount.
      }
    }

    const source: CurrencyCode = isCurrencyCode(sourceCurrency) ? sourceCurrency : "USD";
    const convertedMinor = convertedMinorAmount(amountMinor, source, currency, rates[source], rates[currency]);
    paidRevenueMinor += convertedMinor;
    const month = order.createdAt.toISOString().slice(0, 7);
    const monthRow = monthlyMap.get(month) ?? { month, revenueMinor: 0, orders: 0 };
    monthRow.revenueMinor += convertedMinor;
    monthRow.orders += 1;
    monthlyMap.set(month, monthRow);
    const courseName = order.course?.title || "Course";
    const courseRow = courseMap.get(courseName) ?? { name: courseName, revenueMinor: 0, orders: 0 };
    courseRow.revenueMinor += convertedMinor;
    courseRow.orders += 1;
    courseMap.set(courseName, courseRow);
  }

  let courseCatalogMinor = 0;
  for (const course of courses) {
    const effectiveUsdCents = course.discountPriceUsd && course.discountPriceUsd < course.priceUsd ? course.discountPriceUsd : course.priceUsd;
    courseCatalogMinor += convertedMinorAmount(effectiveUsdCents, "USD", currency, rates.USD, rates[currency]);
  }

  const averageCourseMinor = courses.length ? Math.round(courseCatalogMinor / courses.length) : 0;

  return NextResponse.json({
    selectedCurrency: currency,
    currencies: CURRENCY_OPTIONS,
    rates,
    paidRevenueMinor,
    paidOrderCount: paidOrders.length,
    courseCatalogMinor,
    averageCourseMinor,
    gatewayVerifiedCount,
    source: gatewayVerifiedCount > 0 ? "Razorpay payments plus stored orders" : "Stored paid orders",
    razorpayConfigured: isConfigured,
    monthlySales: [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month)).map((item) => ({ ...item, revenue: item.revenueMinor / 100 })),
    topCourses: [...courseMap.values()].sort((a, b) => b.revenueMinor - a.revenueMinor).slice(0, 10).map((item) => ({ ...item, revenue: item.revenueMinor / 100 })),
  }, { headers: { "Cache-Control": "private, no-store" } });
}
