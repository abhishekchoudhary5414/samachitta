import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { uploadCourseMediaToDrive } from "@/lib/google/drive";

const ALLOWED_MIME = new Set(["image/webp", "image/jpeg", "image/png"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getSession();
  if (session?.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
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
      folderPath: ["LifeCoaches"],
    });
    return NextResponse.json({ imageUrl: uploaded.imageUrl }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/coaches/profile-image error:", error);
    return NextResponse.json({ error: "Photo upload failed. Check Drive configuration and try again." }, { status: 500 });
  }
}