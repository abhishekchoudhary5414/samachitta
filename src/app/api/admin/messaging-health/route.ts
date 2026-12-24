import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getAbly } from "@/lib/messaging";

export async function GET(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });

  const periodParam = Number(new URL(request.url).searchParams.get("days") || 7);
  const periodDays = periodParam === 30 ? 30 : 7;
  const now = Date.now();
  const databaseAvailable = await prisma.$queryRaw`SELECT 1`.then(() => true).catch(() => false);

  let ablyStatus: "connected" | "disconnected" = "disconnected";
  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const nextRenewal = new Date(monthStart);
  nextRenewal.setUTCMonth(nextRenewal.getUTCMonth() + 1);

  const periodStart = new Date(now - periodDays * 24 * 60 * 60 * 1000);

  const [persistedPeriodMessages, persistedPeriodConversations, persistedPresenceUsers, persistedMonthlyMessages] = databaseAvailable
    ? await Promise.all([
        prisma.message.count({ where: { createdAt: { gte: periodStart } } }),
        prisma.conversation.count({ where: { createdAt: { gte: periodStart } } }),
        prisma.userPresence.count({ where: { lastSeenAt: { gte: periodStart } } }),
        prisma.message.count({ where: { createdAt: { gte: monthStart } } }),
      ])
    : [0, 0, 0, 0];

  let usage: {
    periodDays: number;
    messages: number;
    connections: number;
    channels: number;
    apiRequests: number | null;
    monthlyUsed: number;
    monthlyAllowance: number;
    monthlyRemaining: number;
    monthlyUsagePercent: number;
    renewsAt: string;
  } | null = null;

  try {
    const ably = await getAbly();
    await ably.time();
    ablyStatus = "connected";
  } catch (error) {
    console.error("GET /api/admin/messaging-health Ably check error:", error);
  }

  const monthlyAllowance = 6_000_000;
  const monthlyRemaining = Math.max(0, monthlyAllowance - persistedMonthlyMessages);
  usage = {
    periodDays,
    messages: persistedPeriodMessages,
    connections: persistedPresenceUsers,
    channels: persistedPeriodConversations,
    apiRequests: null,
    monthlyUsed: persistedMonthlyMessages,
    monthlyAllowance,
    monthlyRemaining,
    monthlyUsagePercent: Math.min(100, (persistedMonthlyMessages / monthlyAllowance) * 100),
    renewsAt: nextRenewal.toISOString(),
  };

  const checkedAt = new Date().toISOString();
  return Response.json(
    {
      database: databaseAvailable ? "available" : "unavailable",
      ably: ablyStatus,
      usage,
      periodDays,
      checkedAt,
    },
    { status: databaseAvailable && ablyStatus === "connected" ? 200 : 503 }
  );
}
