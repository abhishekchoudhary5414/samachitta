import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { isCurrencyCode } from "@/lib/currency";
import { isTimezoneInCountry } from "@/lib/country-timezone";
import { prisma } from "@/lib/prisma";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const updates: { currency?: string; countryCode?: string; timezone?: string } = {};

    if (body.currency !== undefined) {
      if (!isCurrencyCode(body.currency)) {
        return NextResponse.json({ error: "Choose a supported currency." }, { status: 400 });
      }
      updates.currency = body.currency;
    }

    const hasLocationUpdate = body.countryCode !== undefined || body.timezone !== undefined;
    if (hasLocationUpdate) {
      const countryCode = typeof body.countryCode === "string" ? body.countryCode.trim().toUpperCase() : "";
      const timezone = typeof body.timezone === "string" ? body.timezone.trim() : "";
      if (!/^[A-Z]{2}$/.test(countryCode) || !isTimezoneInCountry(countryCode, timezone)) {
        return NextResponse.json({ error: "Choose a valid time zone for the selected country." }, { status: 400 });
      }

      const existing = await prisma.user.findUnique({
        where: { id: session.userId },
        select: { timezone: true, role: true, lifeCoachProfile: { select: { id: true } } },
      });
      if (!existing) return NextResponse.json({ error: "Account not found." }, { status: 404 });
      const coach = session.role === "LIFE_COACH" && existing.lifeCoachProfile;
      const timezoneChanged = existing.timezone !== timezone;
      if (coach && timezoneChanged && body.confirmAvailabilityTimezone !== true) {
        const scheduled = await prisma.coachWeeklyAvailability.count({ where: { coachId: existing.lifeCoachProfile!.id } });
        if (scheduled > 0) {
          return NextResponse.json(
            { error: "Changing your time zone also updates all recurring availability. Confirm to continue.", confirmationRequired: true },
            { status: 409 }
          );
        }
      }

      updates.countryCode = countryCode;
      updates.timezone = timezone;

      if (coach && timezoneChanged && body.confirmAvailabilityTimezone === true) {
        await prisma.$transaction([
          prisma.user.update({ where: { id: session.userId }, data: updates }),
          prisma.coachWeeklyAvailability.updateMany({
            where: { coachId: existing.lifeCoachProfile!.id },
            data: { timezone },
          }),
        ]);
        return NextResponse.json({ ...updates, availabilityUpdated: true });
      }
    }

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: updates,
      select: { currency: true, countryCode: true, timezone: true },
    });
    return NextResponse.json(user);
  } catch (error) {
    console.error("PATCH /api/account/preferences error:", error);
    return NextResponse.json({ error: "Unable to save account preferences." }, { status: 500 });
  }
}
