import { z } from "zod";
import { getAbly, getCurrentMessagingUser, isMessagingError, requireConversationAccess } from "@/lib/messaging";

type Context = { params: Promise<{ conversationId: string }> };
const recent = new Map<string, number>();

export async function POST(request: Request, context: Context) {
  try {
    const user = await getCurrentMessagingUser();
    const { conversationId } = await context.params;
    const conversation = await requireConversationAccess(conversationId, user.id);
    const parsed = z.object({ typing: z.boolean() }).safeParse(await request.json().catch(() => null));
    if (!parsed.success) return Response.json({ error: "Invalid typing state." }, { status: 400 });
    const now = Date.now();
    const key = `${user.id}:${conversationId}`;
    for (const [recentKey, at] of recent) if (now - at > 60_000) recent.delete(recentKey);
    if (now - (recent.get(key) || 0) < 700) return Response.json({ ok: true, throttled: true });
    recent.set(key, now);
    const recipient = conversation.userLowId === user.id ? conversation.userHighId : conversation.userLowId;
    const ably = await getAbly();
    await ably.channels.get(`conversation:${conversationId}`).publish("typing", { userId: user.id, typing: parsed.data.typing, expiresAt: new Date(now + 5000).toISOString() });
    await ably.channels.get(`user:${recipient}`).publish("typing", { conversationId, userId: user.id, typing: parsed.data.typing, expiresAt: new Date(now + 5000).toISOString() });
    return Response.json({ ok: true });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("POST /api/messages/[conversationId]/typing error:", error);
    return Response.json({ error: "Unable to publish typing state." }, { status: 503 });
  }
}
