import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  DEFAULT_ANSWER_OPTIONS,
  MENTAL_WELLNESS_SLUG,
  type AnswerOptionDef,
} from "@/lib/assessments/questions";
import DashboardClient from "./DashboardClient";


export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ chatEmail?: string | string[] }> }) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const params = await searchParams;
  const chatEmailParam = Array.isArray(params.chatEmail) ? params.chatEmail[0] : params.chatEmail;
  const initialChatEmail = chatEmailParam?.trim().toLowerCase() || null;

  const [user, enrollments, bookings, orders] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        timezone: true,
        countryCode: true,
        currency: true,
        dob: true,
        gender: true,
        isAssessmentComplete: true,
      },
    }),
    prisma.enrollment.findMany({
      where: { userId: session.userId },
      include: {
        course: {
          include: {
            modules: { include: { lessons: true } },
          },
        },
      },
      orderBy: { enrolledAt: "desc" },
    }),
    prisma.booking.findMany({
      where: { userId: session.userId },
      include: { sessionType: true },
      orderBy: { scheduledDate: "desc" },
    }),
    prisma.order.findMany({
      where: { userId: session.userId },
      include: { course: true, payments: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  if (!user) {
    redirect("/login");
  }

  let pendingAssessment: {
    title: string;
    slug: string;
    questions: Array<{
      id: string;
      questionOrder: number;
      category: string;
      questionText: string;
    }>;
    answerOptions: AnswerOptionDef[];
  } | null = null;

  if (!user.isAssessmentComplete) {
    const assessment = await prisma.assessment.findUnique({
      where: { slug: MENTAL_WELLNESS_SLUG },
      include: {
        questions: {
          where: { isActive: true },
          orderBy: { questionOrder: "asc" },
          select: {
            id: true,
            questionOrder: true,
            category: true,
            questionText: true,
          },
        },
      },
    });

    if (assessment && assessment.isActive && assessment.questions.length > 0) {
      pendingAssessment = {
        title: assessment.title,
        slug: assessment.slug,
        questions: assessment.questions,
        answerOptions:
          (assessment.answerOptions as unknown as AnswerOptionDef[] | null) ||
          DEFAULT_ANSWER_OPTIONS,
      };
    }
  }

  const completedLessons = await prisma.lessonProgress.findMany({
    where: { userId: session.userId, completed: true },
    select: { lessonId: true },
  });
  const completedSet = new Set(completedLessons.map((p) => p.lessonId));

  const formattedEnrollments = enrollments.map((e) => {
    const allLessons = e.course.modules.flatMap((m) => m.lessons);
    const total = allLessons.length;
    const done = allLessons.filter((l) => completedSet.has(l.id)).length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    return {
      id: e.id,
      courseTitle: e.course.title,
      courseSlug: e.course.slug,
      durationLabel: e.course.durationLabel,
      progressPercent: percent,
      completedLessonIds: allLessons
        .filter((lesson) => completedSet.has(lesson.id))
        .map((lesson) => lesson.id),
      modules: e.course.modules.map((module) => ({
        title: module.title,
        lessons: module.lessons.map((lesson) => ({
          id: lesson.id,
          title: lesson.title,
          description: lesson.description,
          videoUrl: lesson.videoUrl,
          durationMinutes: lesson.durationMinutes,
        })),
      })),
    };
  });

  const formattedBookings = bookings.map((b) => ({
    id: b.id,
    sessionName: b.sessionType.name,
    scheduledDate: b.scheduledDate.toISOString().split("T")[0],
    scheduledTime: b.scheduledTime,
    timezone: b.timezone,
    meetingUrl: b.meetingUrl || "",
    status: b.status,
  }));

  const formattedOrders = orders.map((o) => ({
    id: o.id,
    courseTitle: o.course?.title || "Coaching / Order",
    amountUsd: o.payments.find((payment) => payment.status === "PAID")?.amountUsd ?? o.payments[0]?.amountUsd ?? o.amountUsd,
    currency: (o.payments.find((payment) => payment.status === "PAID")?.currency ?? o.payments[0]?.currency ?? o.currency).toUpperCase(),
    status: o.status,
    createdAt: o.createdAt.toISOString().split("T")[0],
  }));

  return (
    <DashboardClient
      user={user}
      enrollments={formattedEnrollments}
      bookings={formattedBookings}
      orders={formattedOrders}
      pendingAssessment={pendingAssessment}
      initialChatEmail={initialChatEmail}
    />
  );
}
