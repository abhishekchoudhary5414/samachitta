import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [customers, attempts, subscribers] = await Promise.all([
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      select: { email: true, name: true },
    }),
    prisma.assessmentAttempt.findMany({
      select: {
        participantEmail: true,
        participantName: true,
        user: { select: { email: true, name: true } },
      },
    }),
    prisma.newsletterSubscriber.findMany({
      where: { isActive: true },
      select: { email: true, name: true },
    }),
  ]);

  const recipients = new Map<
    string,
    { email: string; name: string; sources: Set<string>; subscribed: boolean }
  >();

  const addRecipient = (
    emailValue: string | null | undefined,
    nameValue: string | null | undefined,
    source: string,
    subscribed = false
  ) => {
    const email = emailValue?.trim().toLowerCase() || "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return;
    const existing = recipients.get(email) ?? {
      email,
      name: "",
      sources: new Set<string>(),
      subscribed: false,
    };
    if (!existing.name && nameValue?.trim()) existing.name = nameValue.trim();
    existing.sources.add(source);
    existing.subscribed ||= subscribed;
    recipients.set(email, existing);
  };

  customers.forEach((customer) => addRecipient(customer.email, customer.name, "Account"));
  attempts.forEach((attempt) =>
    addRecipient(
      attempt.participantEmail || attempt.user?.email,
      attempt.participantName || attempt.user?.name,
      "Assessment"
    )
  );
  subscribers.forEach((subscriber) =>
    addRecipient(subscriber.email, subscriber.name, "Newsletter", true)
  );

  return NextResponse.json({
    recipients: [...recipients.values()]
      .map((recipient) => ({
        email: recipient.email,
        name: recipient.name,
        sources: [...recipient.sources],
        subscribed: recipient.subscribed,
      }))
      .sort((a, b) => a.email.localeCompare(b.email)),
  });
}