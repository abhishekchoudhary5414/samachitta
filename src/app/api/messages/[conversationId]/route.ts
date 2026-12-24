import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";

type Context = { params: Promise<{ conversationId: string }> };

export async function GET(request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    const conversation = await requireConversationAccess(conversationId, user.id);
    const peerId = conversation.userLowId === user.id ? conversation.userHighId : conversation.userLowId;
    const url = new URL(request.url);
    const cursor = url.searchParams.get("before");
    const take = Math.min(100, Math.max(1, Number(url.searchParams.get("limit")) || 50));
    const messages = await prisma.message.findMany({
      where: { conversationId },
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take,
      include: {
        sender: { select: { id: true, name: true, email: true } },
        receipts: { where: { recipientId: peerId }, select: { recipientId: true, deliveredAt: true, readAt: true } },
      },
    });
    return Response.json({ messages: messages.reverse() });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("GET /api/messages/[conversationId] error:", error);
    return Response.json({ error: "Unable to load messages." }, { status: 500 });
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    const conversation = await requireConversationAccess(conversationId, user.id);
    const parsed = z.object({ clientMessageId: z.string().uuid(), content: z.string().trim().min(1).max(4000), replyToMessageId: z.string().optional() }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Message must contain a client message ID and 1–4000 characters." }, { status: 400 });
    const recipient = conversation.userLowId === user.id ? conversation.userHighId : conversation.userLowId;
    if (parsed.data.replyToMessageId) {
      const replyTarget = await prisma.message.findFirst({ where: { id: parsed.data.replyToMessageId, conversationId }, select: { id: true } });
      if (!replyTarget) return Response.json({ error: "The replied-to message is not in this conversation." }, { status: 400 });
    }
    let message;
    try {
      message = await prisma.$transaction(async (tx) => {
        const created = await tx.message.create({
          data: {
            conversationId,
            senderId: user.id,
            clientMessageId: parsed.data.clientMessageId,
            content: parsed.data.content,
            replyToMessageId: parsed.data.replyToMessageId,
            receipts: { create: { recipientId: recipient } },
          },
          include: { sender: { select: { id: true, name: true, email: true } }, receipts: { where: { recipientId: recipient }, select: { recipientId: true, deliveredAt: true, readAt: true } } },
        });
        await tx.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: created.createdAt } });
        return created;
      });
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "P2002") {
        const existing = await prisma.message.findUnique({ where: { senderId_clientMessageId: { senderId: user.id, clientMessageId: parsed.data.clientMessageId } }, include: { sender: { select: { id: true, name: true, email: true } }, receipts: { where: { recipientId: recipient }, select: { recipientId: true, deliveredAt: true, readAt: true } } } });
        if (existing?.conversationId === conversationId) return Response.json({ message: existing, duplicate: true });
      }
      throw error;
    }
    try {
      const ably = await getAbly();
      await ably.channels.get(`conversation:${conversationId}`).publish("message.created", message);
      await ably.channels.get(`user:${recipient}`).publish("message.notification", { conversationId, messageId: message.id });
    } catch (publishError) {
      console.error("Persisted message could not be published to Ably:", publishError);
    }
    return Response.json({ message, duplicate: false }, { status: 201 });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/[conversationId] error:", error);
    return Response.json({ error: "Unable to send message." }, { status: 500 });
  }
}
