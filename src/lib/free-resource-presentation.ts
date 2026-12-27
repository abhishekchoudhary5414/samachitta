const FILE_SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"];

export function formatResourceFileSize(value: string | null): string | null {
  if (value === null || value.trim() === "") return null;

  const bytes = Number(value);
  if (!Number.isFinite(bytes) || bytes < 0) return null;

  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < FILE_SIZE_UNITS.length - 1) {
    size /= 1024;
    unitIndex += 1;
  }

  const maximumFractionDigits =
    unitIndex > 0 && size < 100 ? 1 : 0;
  const formattedSize = new Intl.NumberFormat("en-US", {
    maximumFractionDigits,
    minimumFractionDigits: 0,
  }).format(size);

  return `${formattedSize} ${FILE_SIZE_UNITS[unitIndex]}`;
}

export function resourceThumbnailUrl(
  thumbnailUrl: string | null,
  thumbnailDriveId: string | null,
): string | null {
  if (thumbnailUrl) return thumbnailUrl;
  if (!thumbnailDriveId) return null;
  return `/api/free-resources/assets/${encodeURIComponent(thumbnailDriveId)}`;
}
