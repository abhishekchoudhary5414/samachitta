import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

const progressSchema = z.object({ progressSeconds: z.number().int().min(0).max(86_400), durationSeconds: z.number().int().min(0).max(86_400) });

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return Response.json({ error: "Authentication required." }, { status: 401 });
  if (session.role !== "CUSTOMER") return Response.json({ error: "Student access required." }, { status: 403 });
  const { id } = await context.params;
  const resource = await prisma.freeResource.findFirst({ where: { id, status: "PUBLISHED", resourceType: "VIDEO" }, select: { id: true } });
  if (!resource) return Response.json({ error: "Video not found." }, { status: 404 });
  const parsed = progressSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid playback progress." }, { status: 400 });
  const duration = parsed.data.durationSeconds;
  const position = Math.min(parsed.data.progressSeconds, duration || parsed.data.progressSeconds);
  const isCompleted = duration > 0 && position / duration >= 0.9;
  const progress = await prisma.resourceVideoProgress.upsert({
    where: { studentId_resourceId: { studentId: session.userId, resourceId: id } },
    create: { studentId: session.userId, resourceId: id, progressSeconds: position, durationSeconds: duration, isCompleted },
    update: { progressSeconds: position, durationSeconds: duration, isCompleted, lastWatchedAt: new Date() },
  });
  return Response.json({ progressSeconds: progress.progressSeconds, durationSeconds: progress.durationSeconds, isCompleted: progress.isCompleted });
}
