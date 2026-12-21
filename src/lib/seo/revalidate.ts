import { revalidatePath } from "next/cache";
import { submitIndexNow } from "@/lib/seo/indexnow";

export async function revalidatePublicSeo(paths: string[] = []) {
  for (const path of ["/sitemap.xml", "/llms.txt", "/llms-full.txt", "/llms.full.txt", "/courses", "/blog", "/learn", ...paths]) {
    revalidatePath(path);
  }
  revalidatePath("/sitemaps/[...segments]", "page");
  // Only explicitly changed URLs are submitted; never send the whole site on deploy.
  await submitIndexNow(paths);
}
