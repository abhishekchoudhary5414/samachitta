import { getSession } from "@/lib/auth";
import { uploadResourceToDrive } from "@/lib/google/resource-drive";

export const runtime = "nodejs";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export async function POST(request: Request) {
    const session = await getSession(); if (!session || session.role !== "ADMIN") return Response.json({ error: "Forbidden" }, { status: 403 });
    const form = await request.formData().catch(() => null); const file = form?.get("file"); const usage = form?.get("usage") === "cover" ? "cover" : "content";
    if (!(file instanceof File)) return Response.json({ error: "Choose an image file." }, { status: 400 });
    if (file.size < 1 || file.size > MAX_IMAGE_BYTES) return Response.json({ error: "Images must be smaller than 8 MB." }, { status: 413 });
    const allowed = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"]]); const ext = allowed.get(file.type); if (!ext) return Response.json({ error: "Use a PNG, JPEG, or WebP image." }, { status: 415 });
    const buffer = Buffer.from(await file.arrayBuffer()); const valid = file.type === "image/png" ? buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : file.type === "image/jpeg" ? buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 : buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP";
    if (!valid) return Response.json({ error: "Image content does not match the selected file type." }, { status: 415 });
    try { const result = await uploadResourceToDrive({ buffer, fileName: `resource-image-${Date.now()}.${ext}`, mimeType: file.type, folder: usage === "cover" ? "Covers" : "Content Images" }); return Response.json({ ...result, alt: file.name.replace(/\.[^.]+$/, ""), caption: "" }, { status: 201 }); }
    catch { return Response.json({ error: "Google Drive image upload failed." }, { status: 502 }); }
}
