const MAX_BROWSER_COMPRESSION_BYTES = 100 * 1024 * 1024;

export async function compressPdf(
  file: File,
): Promise<{ file: File; compressed: boolean; skipped: boolean }> {
  if (file.size > MAX_BROWSER_COMPRESSION_BYTES) {
    return { file, compressed: false, skipped: true };
  }

  const { PDFDocument } = await import("pdf-lib");
  const document = await PDFDocument.load(await file.arrayBuffer());
  const compressedBytes = await document.save({ useObjectStreams: true });

  if (compressedBytes.byteLength >= file.size) {
    return { file, compressed: false, skipped: false };
  }

  const output = new ArrayBuffer(compressedBytes.byteLength);
  new Uint8Array(output).set(compressedBytes);
  return {
    file: new File([output], file.name, {
      type: "application/pdf",
      lastModified: file.lastModified,
    }),
    compressed: true,
    skipped: false,
  };
}
