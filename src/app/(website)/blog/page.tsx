import { pageMetadata } from "@/lib/seo/metadata";
import { prisma } from "@/lib/prisma";
import { revalidatePublicSeo } from "@/lib/seo/revalidate";
import { NatureScene, LotusHorizon } from "./BlogScenery";
import BlogListing from "./BlogListing";
import styles from "./blog.module.css";

export const dynamic = "force-dynamic";
export const metadata = pageMetadata("/blog");

export default async function BlogListingPage() {
  const now = new Date();
  const duePosts = await prisma.blog.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: now } },
    select: { id: true, slug: true },
    take: 100,
    orderBy: { scheduledAt: "asc" },
  });

  if (duePosts.length) {
    await prisma.blog.updateMany({
      where: { id: { in: duePosts.map((post) => post.id) }, status: "SCHEDULED", scheduledAt: { lte: now } },
      data: { status: "PUBLISHED", publishedAt: now },
    });
    await revalidatePublicSeo(duePosts.map((post) => `/blog/${post.slug}`));
  }

  const categories = await prisma.blogCategory.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, slug: true },
  });

  return (
    <main className={styles.page}>
      <NatureScene />
      <BlogListing categories={categories} />
      <LotusHorizon />
    </main>
  );
}
