import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { uploadCourseMediaToDrive } from "@/lib/google/drive";

const ALLOWED_MIME = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Sign in to update your profile photo." }, { status: 401 });
  if (session.role !== "LIFE_COACH") return NextResponse.json({ error: "Coach access required." }, { status: 403 });

  try {
    const coach = await prisma.lifeCoach.findUnique({ where: { userId: session.userId }, select: { id: true } });
    if (!coach) return NextResponse.json({ error: "Coach profile not found." }, { status: 404 });

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose a photo to upload." }, { status: 400 });
    if (!ALLOWED_MIME.has(file.type)) return NextResponse.json({ error: "Use a JPEG, PNG, or WebP image." }, { status: 400 });
    if (!file.size || file.size > MAX_SIZE_BYTES) return NextResponse.json({ error: "Photo must be smaller than 5 MB." }, { status: 400 });

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const uploaded = await uploadCourseMediaToDrive({
      buffer: Buffer.from(await file.arrayBuffer()),
      fileName: `${Date.now()}-${safeName}`,
      mimeType: file.type,
      folderPath: ["LifeCoaches", coach.id],
    });
    return NextResponse.json({ imageUrl: uploaded.imageUrl }, { status: 201 });
  } catch (error) {
    console.error("POST /api/coach/profile-image error:", error);
    return NextResponse.json({ error: "Photo upload failed. Check Drive configuration and try again." }, { status: 500 });
  }
}