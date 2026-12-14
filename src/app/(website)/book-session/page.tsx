import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import Breadcrumb from "@/components/common/Breadcrumb";
import BookingClient from "./BookingClient";

export const metadata: Metadata = {
  title: "Book a 1-on-1 Session",
  description:
    "Schedule a personalized meditation or manifestation coaching session in your US timezone.",
};


export default async function BookSessionPage() {
  const session = await getSession();

  let sessionTypes: Array<{
    id: string;
    name: string;
    description: string;
    durationMinutes: number;
    priceUsd: number;
  }> = [];

  try {
    sessionTypes = await prisma.sessionType.findMany({
      where: { isActive: true },
      orderBy: { priceUsd: "asc" },
    });
  } catch {
    // Graceful fallback
  }

  return (
    <>
      <Breadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Book a Session" }]}
      />
      <BookingClient
        sessionTypes={sessionTypes}
        defaultName={session?.name || ""}
        defaultEmail={session?.email || ""}
      />
    </>
  );
}
