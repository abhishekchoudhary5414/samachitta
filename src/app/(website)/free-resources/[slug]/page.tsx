import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getPublicResource, publicResourceSelect, serializeResource } from "@/lib/resources";
import { SITE_URL } from "@/lib/seo/config";
import { ogImageUrl } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import ResourceDetailClient, { type ResourceDetailData } from "./ResourceDetailClient";
import type { ResourceCardData } from "@/components/free-resources/ResourceCard";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const resource = await getPublicResource(slug);
  if (!resource) return { title: "Resource not found", robots: { index: false, follow: false } };
  const title = resource.metaTitle || resource.title;
  const description = resource.metaDescription || resource.shortDescription;
  const canonical = resource.canonicalUrl || `${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`;
  const image = ogImageUrl(resource.ogTitle || title, resource.ogDescription || description, resource.thumbnailUrl);
  return {
    title: { absolute: title }, description,
    alternates: { canonical },
    robots: resource.isIndexable ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "article", url: canonical, title: resource.ogTitle || title, description: resource.ogDescription || description, images: [{ url: image, width: 1200, height: 630, alt: resource.imageAltText || title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function FreeResourceDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const resource = await getPublicResource(slug);
  if (!resource) notFound();
  const session = await getSession();
  const student = session?.role === "CUSTOMER" ? session.userId : null;
  const [liked, related, courseRecommendations, progress] = await Promise.all([
    student ? prisma.resourceLike.findUnique({ where: { studentId_resourceId: { studentId: student, resourceId: resource.id } }, select: { id: true } }) : null,
    prisma.freeResource.findMany({ where: { status: "PUBLISHED", categoryId: resource.category.id, id: { not: resource.id } }, select: publicResourceSelect(), orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }], take: 4 }),
    prisma.course.findMany({ where: { isPublished: true, isArchived: false }, select: { title: true, slug: true, subtitle: true, imageUrl: true }, orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }], take: 3 }),
    student && resource.resourceType === "VIDEO" ? prisma.resourceVideoProgress.findUnique({ where: { studentId_resourceId: { studentId: student, resourceId: resource.id } }, select: { progressSeconds: true } }) : null,
  ]);
  const serialized = { ...serializeResource(resource), liked: Boolean(liked) } as ResourceDetailData;
  const relatedCards = related.map((item) => ({ ...serializeResource(item), liked: false })) as ResourceCardData[];
  const siteCanonical = `${SITE_URL}/free-resources/${encodeURIComponent(resource.slug)}`;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CreativeWork", "@id": `${siteCanonical}#resource`, name: resource.title, description: resource.shortDescription, url: siteCanonical, inLanguage: "en-US", author: resource.author ? { "@type": "Person", name: resource.author } : { "@type": "Organization", name: "SamaChitta" }, datePublished: resource.publishedAt?.toISOString(), dateModified: resource.updatedAt.toISOString(), image: resource.thumbnailUrl || undefined, keywords: [resource.primaryKeyword, ...resource.secondaryKeywords, ...resource.tags].filter(Boolean).join(", "), about: { "@type": "Thing", name: resource.category.name } },
      { "@type": resource.resourceType === "VIDEO" ? "VideoObject" : "LearningResource", name: resource.title, description: resource.shortDescription, thumbnailUrl: resource.thumbnailUrl || undefined, uploadDate: resource.publishedAt?.toISOString(), duration: resource.durationSeconds ? `PT${resource.durationSeconds}S` : undefined, learningResourceType: resource.resourceType, isAccessibleForFree: true, url: siteCanonical },
      { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: SITE_URL }, { "@type": "ListItem", position: 2, name: "Free Resources", item: `${SITE_URL}/free-resources` }, { "@type": "ListItem", position: 3, name: resource.title, item: siteCanonical }] },
    ],
  };
  return <>
    <JsonLd data={schema} />
    <ResourceDetailClient resource={serialized} related={relatedCards} courseRecommendations={courseRecommendations} isAuthenticated={Boolean(student)} initialProgress={progress?.progressSeconds || 0} />
  </>;
}
