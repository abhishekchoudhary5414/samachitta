import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { uploadCourseMediaToDrive } from "@/lib/google/drive";

const ALLOWED_MIME = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/gif",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const slot = (formData.get("slot") as string) || "THUMBNAIL";
    const courseId = (formData.get("courseId") as string) || null;
    const categoryId = (formData.get("categoryId") as string) || null;
    const altText = (formData.get("altText") as string) || "";

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Invalid image type. Allowed: WebP, JPEG, PNG, GIF." },
        { status: 400 }
      );
    }
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds 5MB limit." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const folderPath = categoryId
      ? ["Categories"]
      : ["Courses", courseId || "Unassigned", slot];

    const { driveFileId, imageUrl } = await uploadCourseMediaToDrive({
      buffer,
      fileName: `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      mimeType: file.type,
      folderPath,
    });

    const media = await prisma.courseImage.create({
      data: {
        courseId,
        categoryId,
        slot,
        driveFileId,
        imageUrl,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        altText: altText.trim() || null,
      },
    });

    return NextResponse.json({ media }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/media/upload error:", error);
    return NextResponse.json(
      { error: "Failed to upload media to Google Drive." },
      { status: 500 }
    );
  }
}
