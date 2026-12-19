import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import CoachProfile from "@/components/admin/LifeCoach/CoachProfile";

export const dynamic = "force-dynamic";

export default async function AdminCoachDetailPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  return <CoachProfile />;
}
