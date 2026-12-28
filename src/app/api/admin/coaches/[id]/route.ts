import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { normalizePhoneNumber } from "@/lib/phone";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await req.json();

    const coachData: Record<string, unknown> = {};
    if (body.designation !== undefined)
      coachData.designation = String(body.designation).trim();
    if (body.shortBio !== undefined)
      coachData.shortBio = String(body.shortBio).trim();
    if (body.biography !== undefined)
      coachData.biography = String(body.biography).trim();
    if (body.status !== undefined) coachData.status = body.status;
    if (body.experienceYears !== undefined)
      coachData.experienceYears = Number(body.experienceYears);
    if (body.specializations !== undefined)
      coachData.specializations = body.specializations;
    if (body.languages !== undefined) coachData.languages = body.languages;
    if (body.profileImage !== undefined || body.avatarUrl !== undefined)
      coachData.profileImage = String(body.profileImage ?? body.avatarUrl ?? "").trim() || null;

    const normalizedPhone = body.phone === undefined ? undefined : normalizePhoneNumber(String(body.phone));
    if (body.phone !== undefined && !normalizedPhone) {
      return NextResponse.json({ error: "Enter a valid international coach phone number." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const coach = await tx.lifeCoach.update({
        where: { id },
        data: coachData,
      });

      const userData: Record<string, unknown> = {};
      if (body.name !== undefined) userData.name = String(body.name).trim();
      if (body.email !== undefined)
        userData.email = String(body.email).trim().toLowerCase();
      if (normalizedPhone) userData.phone = normalizedPhone;
      if (body.countryCode !== undefined)
        userData.countryCode = String(body.countryCode).trim().toUpperCase();
      if (body.timezone !== undefined) userData.timezone = String(body.timezone).trim();
      if (Object.keys(userData).length > 0) {
        await tx.user.update({ where: { id: coach.userId }, data: userData });
      }

      if (Array.isArray(body.courseIds)) {
        await tx.coachCourse.deleteMany({ where: { coachId: id } });
        if (body.courseIds.length > 0) {
          await tx.coachCourse.createMany({
            data: body.courseIds.map((courseId: string) => ({ coachId: id, courseId })),
            skipDuplicates: true,
          });
        }
      }

      if (body.availability && Array.isArray(body.availability.days)) {
        const availability = body.availability;
        await tx.coachWeeklyAvailability.deleteMany({ where: { coachId: id } });
        await tx.coachWeeklyAvailability.createMany({
          data: availability.days.map((dayOfWeek: number) => ({
            coachId: id,
            dayOfWeek,
            startLocal: availability.startLocal,
            endLocal: availability.endLocal,
            breakStartLocal: availability.breakStartLocal || null,
            breakEndLocal: availability.breakEndLocal || null,
            sessionMinutes: availability.sessionMinutes,
            timezone: body.timezone || "",
            maxSessions: availability.maxSessionsPerDay,
            isActive: true,
          })),
        });
      }

      return coach;
    });

    revalidateTag("homepage-life-coaches", "max");
    return NextResponse.json({ coach: updated });
  } catch (error) {
    console.error("PATCH /api/admin/coaches/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update life coach." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const coach = await prisma.lifeCoach.findUnique({ where: { id } });
    if (!coach) {
      return NextResponse.json({ error: "Coach not found." }, { status: 404 });
    }

    await prisma.lifeCoach.delete({ where: { id } });
    revalidateTag("homepage-life-coaches", "max");
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/coaches/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete life coach." },
      { status: 500 }
    );
  }
}
