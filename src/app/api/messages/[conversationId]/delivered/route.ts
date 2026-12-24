import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ conversationId: string }> };

export async function POST(_request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    await requireConversationAccess(conversationId, user.id);
    const deliveredAt = new Date();
    const result = await prisma.messageReceipt.updateMany({
      where: { recipientId: user.id, deliveredAt: null, message: { conversationId, senderId: { not: user.id } } },
      data: { deliveredAt },
    });
    try {
      await (await getAbly()).channels.get(`conversation:${conversationId}`).publish("messages.delivered", { recipientId: user.id, deliveredAt: deliveredAt.toISOString() });
    } catch (error) {
      console.error("Delivery receipts persisted but could not be published:", error);
    }
    return Response.json({ deliveredAt: deliveredAt.toISOString(), count: result.count });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/[conversationId]/delivered error:", error);
    return Response.json({ error: "Unable to update delivery receipts." }, { status: 500 });
  }
}
