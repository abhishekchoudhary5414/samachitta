import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";

type NotificationReadDelegate = {
  findMany: (args: {
    select: { notificationId: true };
  }) => Promise<Array<{ notificationId: string }>>;
  createMany: (args: {
    data: Array<{ notificationId: string }>;
    skipDuplicates: boolean;
  }) => Promise<{ count: number }>;
};

const notificationRead = (
  prisma as unknown as { adminNotificationRead: NotificationReadDelegate }
).adminNotificationRead;

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [
      users,
      orders,
      bookings,
      contacts,
      assessments,
      completions,
      activityLogs,
      blogLikes,
      readRows,
    ] = await Promise.all([
      prisma.user.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      }),
      prisma.order.findMany({
        where: { status: "PAID" },
        orderBy: { createdAt: "desc" },
        take: 15,
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true } },
        },
      }),
      prisma.booking.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        include: { sessionType: { select: { name: true } } },
      }),
      prisma.contactMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.assessmentAttempt.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
        select: {
          id: true,
          participantName: true,
          participantEmail: true,
          totalScore: true,
          createdAt: true,
          user: { select: { name: true, email: true } },
          assessment: { select: { title: true } },
        },
      }),
      prisma.lessonProgress.findMany({
        where: { completed: true },
        orderBy: { completedAt: "desc" },
        take: 15,
        include: {
          user: { select: { name: true, email: true } },
          lesson: { select: { title: true } },
        },
      }),
      prisma.adminActivityLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.blogLike.findMany({
        where: { blog: { status: "PUBLISHED" } },
        orderBy: { createdAt: "desc" },
        take: 50,
        select: {
          id: true,
          createdAt: true,
          guestId: true,
          user: { select: { name: true, email: true } },
          blog: { select: { title: true, slug: true } },
        },
      }),
      notificationRead.findMany({
        select: { notificationId: true },
      }),
    ]);

    const readSet = new Set(readRows.map((r) => r.notificationId));

    const notifications = [
      ...users.map((u) => ({
        id: `user-${u.id}`,
        category: "Registration",
        title: "New Account Registered",
        message: `${u.name} (${u.email}) registered as ${u.role}.`,
        createdAt: u.createdAt.toISOString(),
      })),
      ...orders.map((o) => ({
        id: `order-${o.id}`,
        category: "Purchase",
        title: "Course Purchased",
        message: `${o.user.name} (${o.user.email}) purchased ${o.course?.title || "a course"}.`,
        createdAt: o.createdAt.toISOString(),
      })),
      ...bookings.map((b) => ({
        id: `booking-${b.id}`,
        category: "Meeting",
        title: "Meeting Scheduled",
        message: `${b.guestName} scheduled ${b.sessionType.name} on ${b.scheduledDate.toISOString().slice(0, 10)} at ${b.scheduledTime}.`,
        createdAt: b.createdAt.toISOString(),
      })),
      ...contacts.map((c) => ({
        id: `contact-${c.id}`,
        category: "Enquiry",
        title: "New Enquiry Received",
        message: `${c.name} (${c.email}): ${c.subject || c.message.slice(0, 60)}`,
        createdAt: c.createdAt.toISOString(),
      })),
      ...assessments.map((a) => ({
        id: `assess-${a.id}`,
        category: "Assessment",
        title: "New Assessment Completed",
        message: `${a.participantName || a.user?.name || "A visitor"}${a.participantEmail || a.user?.email ? ` (${a.participantEmail || a.user?.email})` : ""} completed ${a.assessment.title} (Score: ${a.totalScore}).`,
        createdAt: a.createdAt.toISOString(),
      })),
      ...completions.map((lp) => ({
        id: `complete-${lp.id}`,
        category: "Completion",
        title: "Session / Course Marked Complete",
        message: `${lp.user.name} completed "${lp.lesson.title}".`,
        createdAt: (lp.completedAt || lp.updatedAt).toISOString(),
      })),
      ...activityLogs.map((log) => ({
        id: `log-${log.id}`,
        category: "Security",
        title: log.action,
        message: log.details || log.action,
        createdAt: log.createdAt.toISOString(),
      })),
      ...blogLikes.map((like) => ({
        id: `blog-like-${like.id}`,
        category: "Blog Like",
        title: "A blog article was liked",
        message: `${like.user ? `${like.user.name} (${like.user.email})` : "Guest"} liked “${like.blog.title}”.`,
        createdAt: like.createdAt.toISOString(),
      })),
    ].map((n) => ({ ...n, read: readSet.has(n.id) }))
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const unreadCount = notifications.filter((n) => !n.read).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    console.error("GET /api/admin/notifications error:", error);
    return NextResponse.json(
      { error: "Failed to load notifications." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { ids } = await req.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: "Notification IDs required." }, { status: 400 });
    }

    await notificationRead.createMany({
      data: ids.map((id: string) => ({ notificationId: String(id) })),
      skipDuplicates: true,
    });

    return NextResponse.json({ marked: ids.length });
  } catch (error) {
    console.error("POST /api/admin/notifications error:", error);
    return NextResponse.json(
      { error: "Failed to mark notifications as read." },
      { status: 500 }
    );
  }
}
