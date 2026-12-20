import { pageMetadata } from "@/lib/seo/metadata";
import { prisma } from "@/lib/prisma";
import Breadcrumb from "@/components/common/Breadcrumb";
import MeditationsClient from "./MeditationsClient";

export const metadata = pageMetadata("/meditations");


export default async function MeditationsPage() {
  let meditations: Array<{
    id: string;
    title: string;
    slug: string;
    category: string;
    description: string;
    durationMinutes: number;
    audioUrl: string;
  }> = [];

  try {
    meditations = await prisma.meditation.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: "asc" },
    });
  } catch {
    // Graceful fallback
  }

  return (
    <>
      <Breadcrumb
        items={[{ label: "Home", href: "/" }, { label: "Guided Meditations" }]}
      />
      <MeditationsClient meditations={meditations} />
    </>
  );
}
