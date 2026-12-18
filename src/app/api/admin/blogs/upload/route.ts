import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { uploadBlogImageToDrive } from "@/lib/google/drive";

const ALLOWED_MIME = new Set([
  "image/webp",
  "image/jpeg",
  "image/png",
  "image/gif",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const altText = (formData.get("altText") as string) || "";
    const caption = (formData.get("caption") as string) || "";
    const blogId = (formData.get("blogId") as string) || null;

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

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { driveFileId, imageUrl } = await uploadBlogImageToDrive({
      buffer,
      fileName: `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`,
      mimeType: file.type,
    });

    const imageRecord = await prisma.blogImage.create({
      data: {
        blogId,
        driveFileId,
        imageUrl,
        altText: altText.trim() || null,
        caption: caption.trim() || null,
      },
    });

    return NextResponse.json({ image: imageRecord }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/blogs/upload error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to upload image to Google Drive.",
      },
      { status: 500 }
    );
  }
}
