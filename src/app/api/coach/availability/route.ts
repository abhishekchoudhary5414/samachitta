import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coach = await prisma.lifeCoach.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { timezone: true } },
        weeklyAvailability: { orderBy: [{ dayOfWeek: "asc" }, { startLocal: "asc" }] },
        unavailableDates: { orderBy: { date: "asc" } },
      },
    });

    if (!coach) {
      return NextResponse.json({ error: "Coach profile not found." }, { status: 404 });
    }

    return NextResponse.json({
      timezone: coach.user.timezone,
      weeklyAvailability: coach.weeklyAvailability,
      unavailableDates: coach.unavailableDates,
    });
  } catch (error) {
    console.error("GET /api/coach/availability error:", error);
    return NextResponse.json(
      { error: "Failed to load availability." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "LIFE_COACH") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const coach = await prisma.lifeCoach.findUnique({
      where: { userId: session.userId },
      select: { id: true, user: { select: { timezone: true } } },
    });

    if (!coach) {
      return NextResponse.json({ error: "Coach profile not found." }, { status: 404 });
    }

    const { slots, unavailableDate } = await req.json();

    if (Array.isArray(slots)) {
      await prisma.$transaction([
        prisma.coachWeeklyAvailability.deleteMany({ where: { coachId: coach.id } }),
        prisma.coachWeeklyAvailability.createMany({
          data: slots.map(
            (s: {
              dayOfWeek: number;
              startTime: string;
              endTime: string;
              breakStart?: string;
              breakEnd?: string;
              isActive?: boolean;
            }) => ({
              coachId: coach.id,
              dayOfWeek: Number(s.dayOfWeek),
              startLocal: String(s.startTime),
              endLocal: String(s.endTime),
              breakStartLocal: s.breakStart ? String(s.breakStart) : null,
              breakEndLocal: s.breakEnd ? String(s.breakEnd) : null,
              timezone: coach.user.timezone || "Asia/Kolkata",
              isActive: s.isActive !== false,
            })
          ),
        }),
      ]);
    }

    if (unavailableDate?.date) {
      await prisma.coachUnavailableDate.create({
        data: {
          coachId: coach.id,
          date: new Date(unavailableDate.date),
          reason: unavailableDate.reason || null,
        },
      });
    }

    return NextResponse.json({ saved: true });
  } catch (error) {
    console.error("POST /api/coach/availability error:", error);
    return NextResponse.json(
      { error: "Failed to save availability." },
      { status: 500 }
    );
  }
}
