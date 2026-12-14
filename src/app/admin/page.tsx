import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getCategoryById, getPublishedCourses } from "@/lib/course-utils";
import AdminClient from "./AdminClient";


export default async function AdminPage() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    redirect("/admin/login");
  }

  const [
    totalCustomers,
    courses,
    enrollmentsCount,
    orders,
    bookings,
    customers,
    subscribers,
    messages,
    emailLogs,
    clickLogs,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.course.findMany({
      include: { category: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.enrollment.count(),
    prisma.order.findMany({
      include: { user: true, course: true },
      orderBy: { createdAt: "desc" },
      take: 25,
    }),
    prisma.booking.findMany({
      include: { sessionType: true },
      orderBy: { scheduledDate: "desc" },
      take: 25,
    }),
    prisma.user.findMany({
      where: { role: "CUSTOMER" },
      include: { _count: { select: { enrollments: true, orders: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.contactMessage.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    prisma.emailLog.findMany({
      orderBy: { sentAt: "desc" },
      take: 25,
    }),
    prisma.floatingClickLog
      ? prisma.floatingClickLog.findMany({
          orderBy: { clickedAt: "desc" },
          take: 100,
        })
      : Promise.resolve([]),
  ]);

  const totalRevenueCents = orders
    .filter((o) => o.status === "PAID")
    .reduce((sum, o) => sum + o.amountUsd, 0);

  const jsonCourses = getPublishedCourses();

  return (
    <AdminClient
      stats={{
        totalCustomers,
        totalCourses: jsonCourses.length,
        totalRevenueCents,
        totalEnrollments: enrollmentsCount,
      }}
      courses={jsonCourses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        priceUsd: Math.round(c.pricing.amount * 100),
        level: c.level,
        isPublished: c.isPublished,
        categoryName: getCategoryById(c.category)?.name || c.category,
      }))}
      bookings={bookings.map((b) => ({
        id: b.id,
        guestName: b.guestName,
        guestEmail: b.guestEmail,
        sessionName: b.sessionType.name,
        scheduledDate: b.scheduledDate.toISOString().split("T")[0],
        scheduledTime: b.scheduledTime,
        timezone: b.timezone,
        meetingUrl: b.meetingUrl || "",
        status: b.status,
      }))}
      orders={orders.map((o) => ({
        id: o.id,
        customerEmail: o.user.email,
        courseTitle: o.course?.title || "Order",
        amountUsd: o.amountUsd,
        status: o.status,
        createdAt: o.createdAt.toISOString().split("T")[0],
      }))}
      customers={customers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        status: u.status,
        enrollmentsCount: u._count.enrollments,
        ordersCount: u._count.orders,
      }))}
      subscribersCount={subscribers.length}
      messagesCount={messages.length}
      leads={subscribers.map((s) => ({
        id: s.id,
        name: s.name || "",
        email: s.email,
        phone: s.phone || "",
        service: s.service || "",
        status: s.status || "NEW",
        createdAt: s.createdAt.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        }),
      }))}
      contacts={messages.map((m) => ({
        id: m.id,
        name: m.name,
        email: m.email,
        subject: m.subject,
        message: m.message,
        status: m.status,
        createdAt: m.createdAt.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        }),
      }))}
      clickLogs={clickLogs.map((c) => ({
        id: c.id,
        channel: c.channel,
        ipAddress: c.ipAddress,
        browser: c.browser,
        pageUrl: c.pageUrl || "/",
        clickedAt: c.clickedAt.toLocaleString("en-IN", {
          timeZone: "Asia/Kolkata",
          dateStyle: "medium",
          timeStyle: "short",
        }),
        clickedAtIso: c.clickedAt.toISOString(),
      }))}
      emailLogs={emailLogs.map((l) => ({
        id: l.id,
        recipient: l.recipient,
        subject: l.subject,
        status: l.status,
        sentAt: l.sentAt.toISOString().split("T")[0],
      }))}
    />
  );
}
