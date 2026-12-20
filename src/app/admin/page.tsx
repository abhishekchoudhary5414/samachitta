import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import AdminClient from "./AdminClient";

export const metadata: Metadata = { title: "Admin Dashboard", robots: { index: false, follow: false, noarchive: true } };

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
      include: { user: true, course: true, payments: true },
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

  return (
    <AdminClient
      stats={{
        totalCustomers,
        totalCourses: courses.length,
        totalRevenueCents,
        totalEnrollments: enrollmentsCount,
      }}
      courses={courses.map((c) => ({
        id: c.id,
        title: c.title,
        slug: c.slug,
        priceUsd: c.priceUsd,
        discountPriceUsd: c.discountPriceUsd,
        level: c.level,
        isPublished: c.isPublished,
        categoryName: c.category?.name || "Uncategorized",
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
        amountUsd: o.payments.find((payment) => payment.status === "PAID")?.amountUsd ?? o.payments[0]?.amountUsd ?? o.amountUsd,
        currency: (o.payments.find((payment) => payment.status === "PAID")?.currency ?? o.payments[0]?.currency ?? o.currency).toUpperCase(),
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
