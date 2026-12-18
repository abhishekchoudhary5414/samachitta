import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { deleteBlogImageFromDrive } from "@/lib/google/drive";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await context.params;
    const media = await prisma.courseImage.findUnique({ where: { id } });
    if (!media) {
      return NextResponse.json({ error: "Media not found." }, { status: 404 });
    }

    await deleteBlogImageFromDrive(media.driveFileId).catch(() => {});
    await prisma.courseImage.delete({ where: { id } });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/media/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete media." },
      { status: 500 }
    );
  }
}
