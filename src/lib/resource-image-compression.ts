const MAX_IMAGE_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;
const SUPPORTED_UPLOAD_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export async function compressResourceImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);

  try {
    const scale = Math.min(
      1,
      MAX_IMAGE_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not prepare this image for upload.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY);
    });
    if (!blob) throw new Error("Could not compress this image.");
    if (!SUPPORTED_UPLOAD_TYPES.has(blob.type))
      throw new Error("The browser returned an unsupported image format.");

    if (
      blob.size >= file.size &&
      SUPPORTED_UPLOAD_TYPES.has(file.type)
    ) {
      return file;
    }

    const extension =
      blob.type === "image/webp"
        ? "webp"
        : blob.type === "image/jpeg"
          ? "jpg"
          : "png";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "resource-image";

    return new File([blob], `${baseName}.${extension}`, {
      type: blob.type,
      lastModified: file.lastModified,
    });
  } finally {
    bitmap.close();
  }
}
