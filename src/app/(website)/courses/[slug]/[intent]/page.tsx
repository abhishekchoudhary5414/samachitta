import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingView from "@/components/seo/SeoLandingView";
import { seoIntents } from "@/data/seo/seoIntents";
import { generateSeoLandingMetadata } from "@/lib/seo/generateMetadata";
import { getSeoLandingData } from "@/lib/seo/generateSeoContent";

type Props = { params: Promise<{ slug: string; intent: string }> };

export const dynamic = "force-dynamic";

async function resolve(params: Awaited<Props["params"]>) {
  if (!seoIntents.some((item) => item.category === params.slug && item.slug === params.intent)) return null;
  return getSeoLandingData("intent", params.slug, params.intent);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await resolve(await params);
  if (!data) notFound();
  return generateSeoLandingMetadata(data.page, data.canonicalPath);
}

export default async function SearchIntentPage({ params }: Props) {
  const data = await resolve(await params);
  if (!data) notFound();
  return <SeoLandingView data={data} />;
}
