import { NextResponse } from "next/server";
import { getGoogleAccessToken } from "@/lib/google/calendar";

export async function GET(
  req: Request,
  context: { params: Promise<{ fileId: string }> }
) {
  try {
    const { fileId } = await context.params;
    if (!/^[A-Za-z0-9_-]{10,200}$/.test(fileId)) {
      return new NextResponse("Image not found", { status: 404 });
    }

    const accessToken = await getGoogleAccessToken();

    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
        fileId
      )}?alt=media`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10_000),
      }
    );

    if (!res.ok) {
      return new NextResponse("Image not found", { status: res.status });
    }

    const contentType = res.headers.get("content-type") || "application/octet-stream";
    if (!contentType.startsWith("image/")) {
      return new NextResponse("Unsupported image", { status: 415 });
    }

    const etag = res.headers.get("etag") ?? `"drive-${fileId}"`;
    const headers = {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=3600, must-revalidate",
      ETag: etag,
      "X-Content-Type-Options": "nosniff",
    };
    if (req.headers.get("if-none-match") === etag) {
      return new NextResponse(null, { status: 304, headers });
    }

    const buffer = await res.arrayBuffer();

    return new NextResponse(buffer, {
      status: 200,
      headers,
    });
  } catch (error) {
    console.error("GET /api/blogs/image/[fileId] error:", error);
    return new NextResponse("Failed to load image", { status: 500 });
  }
}
