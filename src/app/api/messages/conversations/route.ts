import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { canMessagePair, getCurrentMessagingUser, isMessagingError, normalizeEmail } from "@/lib/messaging";

export async function GET() {
  try {
    const user = await getCurrentMessagingUser();
    const conversations = await prisma.conversation.findMany({
      where: { participants: { some: { userId: user.id, isArchived: false } } },
      include: {
        participants: true,
        userLow: { select: { id: true, name: true, email: true, role: true, status: true, presence: true } },
        userHigh: { select: { id: true, name: true, email: true, role: true, status: true, presence: true } },
        messages: { orderBy: { createdAt: "desc" }, take: 1, include: { receipts: true } },
      },
      orderBy: [{ lastMessageAt: "desc" }, { createdAt: "desc" }],
      take: 100,
    });
    const accessible = [];
    for (const conversation of conversations) {
      if (conversation.userLow.status !== "ACTIVE" || conversation.userHigh.status !== "ACTIVE") continue;
      if (await canMessagePair(conversation.userLow, conversation.userHigh)) accessible.push(conversation);
    }
    const conversationCounts = await Promise.all(accessible.map(async (conversation) => ({
      conversation,
      unreadCount: await prisma.messageReceipt.count({
        where: { recipientId: user.id, readAt: null, message: { conversationId: conversation.id, senderId: { not: user.id } } },
      }),
    })));
    const mapped = conversationCounts.map(({ conversation, unreadCount }) => ({
      id: conversation.id,
      participant: conversation.userLow.id === user.id ? conversation.userHigh : conversation.userLow,
      preferences: conversation.participants.find((p) => p.userId === user.id),
      lastMessage: conversation.messages[0] ?? null,
      lastMessageAt: conversation.lastMessageAt,
      unreadCount,
    }));
    const totalUnread = mapped.reduce((total, conversation) => total + conversation.unreadCount, 0);
    return Response.json({ conversations: mapped, totalUnread });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("GET /api/messages/conversations error:", error);
    return Response.json({ error: "Unable to load conversations." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentMessagingUser();
    const parsed = z.object({ email: z.string().email().max(254) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Provide a valid email address." }, { status: 400 });
    const target = await prisma.user.findFirst({
      where: { email: normalizeEmail(parsed.data.email), status: "ACTIVE" },
      select: { id: true, name: true, email: true, role: true, status: true },
    });
    if (!target || !(await canMessagePair(user, target))) return Response.json({ error: "No messaging relationship is available for that email." }, { status: 403 });
    const [userLowId, userHighId] = [user.id, target.id].sort();
    const conversation = await prisma.conversation.upsert({
      where: { userLowId_userHighId: { userLowId, userHighId } },
      create: {
        userLowId,
        userHighId,
        createdById: user.id,
        participants: { create: [{ userId: userLowId }, { userId: userHighId }] },
      },
      update: {},
      include: { participants: true },
    });
    return Response.json({ id: conversation.id, participant: target }, { status: 201 });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/conversations error:", error);
    return Response.json({ error: "Unable to start a conversation." }, { status: 500 });
  }
}
