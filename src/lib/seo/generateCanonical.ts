import { SITE_URL } from "@/lib/seo/config";

export function generateCanonical(path: string): string {
  const normalizedPath = `/${path.split("/").filter(Boolean).join("/")}`;
  return normalizedPath === "/" ? SITE_URL : new URL(normalizedPath, `${SITE_URL}/`).toString();
}
