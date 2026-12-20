import { getSession } from "@/lib/auth";
import { uploadResourceToDrive } from "@/lib/google/resource-drive";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return Response.json({ error: "Your admin session expired or is not authorized. Sign in again and retry." }, { status: 403 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload form." }, { status: 400 });
  }

  const file = form.get("file");
  const kind = String(form.get("kind") || "file");
  const resourceType = String(form.get("resourceType") || "PDF");
  if (!(file instanceof File) || kind !== "file") {
    return Response.json({ error: "A PDF resource file is required." }, { status: 400 });
  }

  const name = file.name.toLowerCase();
  const mime = file.type === "application/octet-stream" || !file.type
    ? (name.endsWith(".pdf") ? "application/pdf" : file.type)
    : file.type;
  if (!name.endsWith(".pdf") && mime !== "application/pdf") {
    return Response.json({ error: "Only PDF files are accepted for PDF, workbook, worksheet and ebook resources." }, { status: 415 });
  }

  const maxBytes = Math.max(1, Number(process.env.FREE_RESOURCE_MAX_UPLOAD_BYTES) || 2 * 1024 * 1024 * 1024);
  if (!file.size) return Response.json({ error: "The selected PDF is empty." }, { status: 400 });
  if (file.size > maxBytes) return Response.json({ error: `Maximum PDF size is ${Math.floor(maxBytes / 1024 / 1024)} MB.` }, { status: 413 });

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!buffer.subarray(0, Math.min(buffer.byteLength, 1024)).toString("binary").includes("%PDF-")) {
    return Response.json({ error: "The selected file is not a valid PDF." }, { status: 415 });
  }

  const folder = resourceType === "WORKBOOK"
    ? "Workbooks"
    : resourceType === "WORKSHEET"
      ? "Worksheets"
      : resourceType === "EBOOK"
        ? "eBooks"
        : "PDFs";
  const safeName = file.name.replace(/[^\w.() -]/g, "_").slice(-180) || `resource-${Date.now()}.pdf`;

  try {
    const uploaded = await uploadResourceToDrive({
      buffer,
      fileName: safeName,
      mimeType: "application/pdf",
      folder,
    });
    return Response.json({
      complete: true,
      driveFileId: uploaded.driveFileId,
      fileName: safeName,
      mimeType: "application/pdf",
      fileSize: String(file.size),
    }, { status: 201 });
  } catch (error) {
    console.error("Direct free-resource PDF upload failed", error);
    return Response.json({ error: "Google Drive could not accept the PDF. Check server Google OAuth configuration and Drive permissions." }, { status: 502 });
  }
}
