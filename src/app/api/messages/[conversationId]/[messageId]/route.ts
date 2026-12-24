import { z } from "zod";
import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ conversationId: string; messageId: string }> };

export async function PATCH(request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId, messageId } = await context.params;
    await requireConversationAccess(conversationId, user.id);
    const parsed = z.object({ content: z.string().trim().min(1).max(4000) }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Message must contain 1–4000 characters." }, { status: 400 });
    const message = await prisma.message.findFirst({ where: { id: messageId, conversationId, senderId: user.id, deletedAt: null } });
    if (!message) return Response.json({ error: "Message not found." }, { status: 404 });
    const updated = await prisma.message.update({ where: { id: messageId }, data: { content: parsed.data.content, isEdited: true, editedAt: new Date() } });
    try { await (await getAbly()).channels.get(`conversation:${conversationId}`).publish("message.updated", updated); } catch (error) { console.error("Edited message saved but event publish failed:", error); }
    return Response.json({ message: updated });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("PATCH message error:", error);
    return Response.json({ error: "Unable to edit message." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId, messageId } = await context.params;
    await requireConversationAccess(conversationId, user.id);
    const message = await prisma.message.findFirst({ where: { id: messageId, conversationId, senderId: user.id, deletedAt: null } });
    if (!message) return Response.json({ error: "Message not found." }, { status: 404 });
    const deletedAt = new Date();
    const updated = await prisma.message.update({ where: { id: messageId }, data: { content: "", deletedAt } });
    try { await (await getAbly()).channels.get(`conversation:${conversationId}`).publish("message.deleted", { id: messageId, conversationId, deletedAt: deletedAt.toISOString() }); } catch (error) { console.error("Message deletion saved but event publish failed:", error); }
    return Response.json({ message: updated });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("DELETE message error:", error);
    return Response.json({ error: "Unable to delete message." }, { status: 500 });
  }
}
