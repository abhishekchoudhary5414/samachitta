import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CoachDashboardClient from "./CoachDashboardClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Coach Dashboard", robots: { index: false, follow: false, noarchive: true } };

export default async function CoachDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "LIFE_COACH") {
    redirect("/login?redirect=/coach");
  }

  return <CoachDashboardClient userName={session.name} />;
}
