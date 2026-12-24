import { prisma } from "@/lib/prisma";
import { getCurrentMessagingUser, isMessagingError } from "@/lib/messaging";

export async function GET(request: Request) {
  try {
    const user = await getCurrentMessagingUser();
    if (user.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });

    const url = new URL(request.url);
    const query = url.searchParams.get("q")?.trim() || "";
    const users = await prisma.user.findMany({
      where: {
        status: "ACTIVE",
        id: { not: user.id },
        ...(query ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
          ],
        } : {}),
      },
      orderBy: { name: "asc" },
      take: 30,
      select: { id: true, name: true, email: true, role: true },
    });

    return Response.json({ users });
  } catch (error) {
    if (isMessagingError(error)) return Response.json({ error: error.message }, { status: error.status });
    console.error("GET /api/messages/users error:", error);
    return Response.json({ error: "Unable to load users." }, { status: 500 });
  }
}
