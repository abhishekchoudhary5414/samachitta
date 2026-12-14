import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const { channel, pageUrl } = await request.json();
    if (channel !== "WHATSAPP" && channel !== "EMAIL") {
      return NextResponse.json({ error: "Invalid channel" }, { status: 400 });
    }

    const forwardedFor = request.headers.get("x-forwarded-for");
    const ipAddress =
      forwardedFor?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "Unknown";
    const browser = request.headers.get("user-agent") || "Unknown";

    await prisma.floatingClickLog.create({
      data: {
        channel,
        ipAddress,
        browser,
        pageUrl: typeof pageUrl === "string" ? pageUrl : null,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to log click" }, { status: 500 });
  }
}
