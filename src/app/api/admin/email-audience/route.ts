import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { getAssessmentEmailRecipients } from "@/lib/assessments/assessment-email-recipients";
import { prisma } from "@/lib/prisma";

interface AudienceEntry {
  email: string;
  name: string;
  sources: Set<string>;
  canReceiveCampaigns: boolean;
}

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [users, subscribers, assessmentAttempts] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: { name: true, email: true },
    }),
    prisma.newsletterSubscriber.findMany({
      select: { name: true, email: true, isActive: true },
    }),
    getAssessmentEmailRecipients(),
  ]);

  const audience = new Map<string, AudienceEntry>();
  const addRecipient = (
    rawEmail: string | null | undefined,
    name: string | null | undefined,
    source: string,
    canReceiveCampaigns = false
  ) => {
    const email = rawEmail?.trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;

    const entry = audience.get(email) ?? {
      email,
      name: "",
      sources: new Set<string>(),
      canReceiveCampaigns: false,
    };
    if (!entry.name && name?.trim()) entry.name = name.trim();
    entry.sources.add(source);
    entry.canReceiveCampaigns ||= canReceiveCampaigns;
    audience.set(email, entry);
  };

  users.forEach((user) => addRecipient(user.email, user.name, "Account"));
  subscribers.forEach((subscriber) =>
    addRecipient(subscriber.email, subscriber.name, "Newsletter", subscriber.isActive)
  );
  assessmentAttempts.forEach((attempt) =>
    addRecipient(
      attempt.participantEmail || attempt.userEmail,
      attempt.participantName || attempt.userName,
      "Assessment",
      attempt.marketingConsent
    )
  );

  const recipients = [...audience.values()]
    .map((recipient) => ({ ...recipient, sources: [...recipient.sources] }))
    .sort((a, b) => a.email.localeCompare(b.email));

  return NextResponse.json({ recipients });
}