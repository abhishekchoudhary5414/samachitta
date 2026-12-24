import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ conversationId: string }> };

export async function POST(_request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    const conversation = await requireConversationAccess(conversationId, user.id);
    const now = new Date();
    const unread = await prisma.message.findMany({ where: { conversationId, senderId: { not: user.id }, receipts: { some: { recipientId: user.id, readAt: null } } }, select: { id: true } });
    await prisma.$transaction([
      prisma.conversationParticipant.update({ where: { conversationId_userId: { conversationId, userId: user.id } }, data: { lastReadAt: now } }),
      prisma.messageReceipt.updateMany({ where: { recipientId: user.id, messageId: { in: unread.map((message) => message.id) } }, data: { deliveredAt: now, readAt: now } }),
    ]);
    const recipient = conversation.userLowId === user.id ? conversation.userHighId : conversation.userLowId;
    if (unread.length) {
      try {
        const ably = await getAbly();
        await ably.channels.get(`conversation:${conversationId}`).publish("messages.read", { readerId: user.id, recipientId: recipient, messageIds: unread.map((message) => message.id), readAt: now.toISOString() });
      } catch (error) {
        console.error("Read receipts persisted but could not be published:", error);
      }
    }
    return Response.json({ readAt: now.toISOString(), count: unread.length });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/[conversationId]/read error:", error);
    return Response.json({ error: "Unable to update read receipts." }, { status: 500 });
  }
}
