import { getCurrentMessagingUser, getAbly, isMessagingError } from "@/lib/messaging";
import { prisma } from "@/lib/prisma";
import { canMessagePair } from "@/lib/messaging";
import type { CapabilityOp } from "@ably/pubsub-server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const user = await getCurrentMessagingUser();
    const candidates = await prisma.conversation.findMany({
      where: { participants: { some: { userId: user.id } } },
      include: {
        participants: { select: { userId: true } },
        userLow: { select: { id: true, role: true, status: true } },
        userHigh: { select: { id: true, role: true, status: true } },
      },
    });
    const authorized = [];
    for (const conversation of candidates) {
      const peerId = conversation.userLow.id === user.id ? conversation.userHigh.id : conversation.userLow.id;
      const membershipValid = conversation.participants.length === 2 && conversation.participants.some((participant) => participant.userId === user.id) && conversation.participants.some((participant) => participant.userId === peerId);
      if (membershipValid && conversation.userLow.status === "ACTIVE" && conversation.userHigh.status === "ACTIVE" && await canMessagePair(conversation.userLow, conversation.userHigh)) {
        authorized.push(conversation.id);
      }
    }
    const ably = await getAbly();
    const capability: Record<string, CapabilityOp[] | ["*"]> = { [`user:${user.id}`]: ["subscribe", "presence"] };
    for (const id of authorized) capability[`conversation:${id}`] = ["subscribe"];
    const tokenRequest = await ably.auth.createTokenRequest({
      clientId: user.id,
      capability,
      ttl: 60 * 60 * 1000,
    });
    return Response.json(tokenRequest, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("GET /api/ably/token error:", error);
    return Response.json({ error: "Unable to establish realtime messaging." }, { status: 503 });
  }
}
