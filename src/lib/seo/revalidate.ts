import { revalidatePath } from "next/cache";

export function revalidatePublicSeo(paths: string[] = []) {
  for (const path of ["/sitemap.xml", "/llms.txt", "/llms-full.txt", "/courses", "/blog", ...paths]) {
    revalidatePath(path);
  }
}
