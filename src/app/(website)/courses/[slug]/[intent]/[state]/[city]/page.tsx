import type { Metadata } from "next";
import CityCourseLandingPage, { generateCityMetadata, type CityPageProps } from "@/components/courses/CityCourseLandingPage";

export const dynamic = "force-dynamic";

type CityRouteProps = {
  params: Promise<{ slug: string; intent: string; state: string; city: string }>;
};

async function toCityProps(props: CityRouteProps): Promise<CityPageProps> {
  const { slug, intent, state, city } = await props.params;
  return { params: Promise.resolve({ slug, country: intent, state, city }) };
}

export async function generateMetadata(props: CityRouteProps): Promise<Metadata> {
  return generateCityMetadata(await toCityProps(props));
}

export default async function CityPage(props: CityRouteProps) {
  return CityCourseLandingPage(await toCityProps(props));
}