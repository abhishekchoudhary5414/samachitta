import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingView from "@/components/seo/SeoLandingView";
import { generateSeoLandingMetadata } from "@/lib/seo/generateMetadata";
import { getSeoLandingByPath } from "@/data/seo/seoTopics";
import { getSeoLandingData } from "@/lib/seo/generateSeoContent";

type Props = { params: Promise<{ category: string; slug: string }> };

export const dynamic = "force-dynamic";

async function resolve(params: Awaited<Props["params"]>) {
  const page = getSeoLandingByPath(params.category, params.slug);
  if (!page || (page.type !== "benefit" && page.type !== "audience")) return null;
  return getSeoLandingData(page.type, params.category, params.slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await resolve(await params);
  if (!data) notFound();
  return generateSeoLandingMetadata(data.page, data.canonicalPath);
}

export default async function LearningTopicPage({ params }: Props) {
  const data = await resolve(await params);
  if (!data) notFound();
  return <SeoLandingView data={data} />;
}
