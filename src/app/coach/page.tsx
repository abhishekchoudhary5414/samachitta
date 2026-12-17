import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CoachDashboardClient from "./CoachDashboardClient";

export const dynamic = "force-dynamic";

export default async function CoachDashboardPage() {
  const session = await getSession();
  if (!session || session.role !== "LIFE_COACH") {
    redirect("/login?redirect=/coach");
  }

  return <CoachDashboardClient userName={session.name} />;
}
