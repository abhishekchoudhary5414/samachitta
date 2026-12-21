import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SeoLandingView from "@/components/seo/SeoLandingView";
import { seoQuestions } from "@/data/seo/seoQuestions";
import { generateSeoLandingMetadata } from "@/lib/seo/generateMetadata";
import { getSeoLandingData } from "@/lib/seo/generateSeoContent";

type Props = { params: Promise<{ category: string }> };

export const dynamic = "force-dynamic";

async function resolve(slug: string) {
  const question = seoQuestions.find((item) => item.slug === slug);
  if (!question) return null;
  return getSeoLandingData("learn", question.category, slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await resolve((await params).category);
  if (!data) notFound();
  return generateSeoLandingMetadata(data.page, data.canonicalPath);
}

export default async function LearningArticlePage({ params }: Props) {
  const data = await resolve((await params).category);
  if (!data) notFound();
  return <SeoLandingView data={data} />;
}