import { createHttpClient } from "@ably/pubsub-server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

export class MessagingError extends Error {
  constructor(message: string, public status = 403) {
    super(message);
  }
}

export async function getCurrentMessagingUser() {
  const session = await getSession();
  if (!session) throw new MessagingError("Authentication required.", 401);
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, status: true },
  });
  if (!user || user.status !== "ACTIVE" || user.role !== session.role) {
    throw new MessagingError("Your account is not permitted to use messaging.", 403);
  }
  return user;
}

export async function canMessagePair(first: { id: string; role: string }, second: { id: string; role: string }) {
  if (first.id === second.id) return false;
  if (first.role === "ADMIN" || second.role === "ADMIN") return true;
  if ((first.role === "CUSTOMER" && second.role === "LIFE_COACH") || (first.role === "LIFE_COACH" && second.role === "CUSTOMER")) {
    return true;
  }
  return false;
}

export async function requireConversationAccess(conversationId: string, currentUserId: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    include: {
      userLow: { select: { id: true, name: true, email: true, role: true, status: true } },
      userHigh: { select: { id: true, name: true, email: true, role: true, status: true } },
      participants: { select: { userId: true } },
    },
  });
  if (!conversation || !conversation.participants.some((p) => p.userId === currentUserId)) {
    throw new MessagingError("Conversation not found.", 404);
  }
  if (conversation.userLow.status !== "ACTIVE" || conversation.userHigh.status !== "ACTIVE") {
    throw new MessagingError("Conversation is unavailable.", 403);
  }
  if (!(await canMessagePair(conversation.userLow, conversation.userHigh))) {
    throw new MessagingError("Messaging is no longer authorized for this relationship.", 403);
  }
  return conversation;
}

export function isMessagingError(error: unknown): error is MessagingError {
  return error instanceof MessagingError;
}

export function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

export function getCoachChatHref(email: string, role?: string) {
  return role === "CUSTOMER" ? "/dashboard" : "/login";
}

export function getAbly() {
  const key = process.env.ABLY_API_KEY;
  if (!key) throw new MessagingError("Realtime messaging is not configured.", 503);
  return createHttpClient({ key });
}

