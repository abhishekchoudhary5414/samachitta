import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";

type Context = { params: Promise<{ conversationId: string }> };

export async function POST(_request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    await requireConversationAccess(conversationId, user.id);
    const now = new Date();
    await prisma.userPresence.upsert({ where: { userId: user.id }, create: { userId: user.id, lastSeenAt: now }, update: { lastSeenAt: now } });
    const ably = await getAbly();
    await ably.channels.get(`user:${user.id}`).publish("presence.updated", { userId: user.id, online: true, lastSeenAt: now.toISOString() });
    return Response.json({ lastSeenAt: now.toISOString() });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/[conversationId]/presence error:", error);
    return Response.json({ error: "Unable to update presence." }, { status: 503 });
  }
}
