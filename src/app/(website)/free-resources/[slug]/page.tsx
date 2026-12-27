import { cache } from "react";
import { cookies } from "next/headers";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import {
  RESOURCE_VISITOR_COOKIE,
  resourceLikeIdentityFilter,
  validateResourceVisitorId,
} from "@/lib/free-resource-visitor";
import { getPublicResource, publicResourceSelect, serializeResource } from "@/lib/resources";
import { SITE_URL } from "@/lib/seo/config";
import { ogImageUrl } from "@/lib/seo/metadata";
import JsonLd from "@/components/seo/JsonLd";
import type { ResourceCardData } from "@/components/free-resources/ResourceCard";
import ResourceDetailClient, { type ResourceDetailData } from "./ResourceDetailClient";

type Params = Promise<{ slug: string }>;
type PublicResource = NonNullable<Awaited<ReturnType<typeof getPublicResource>>>;

// generateMetadata and the page both need the resource: fetch it once per request.
const getResource = cache(getPublicResource);

const resourceUrl = (slug: string) => `${SITE_URL}/free-resources/${encodeURIComponent(slug)}`;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const resource = await getResource(slug);
  if (!resource) return { title: "Resource not found", robots: { index: false, follow: false } };

  const title = resource.metaTitle || resource.title;
  const description = resource.metaDescription || resource.shortDescription;
  const ogTitle = resource.ogTitle || title;
  const ogDescription = resource.ogDescription || description;
  const canonical = resource.canonicalUrl || resourceUrl(resource.slug);
  const image = ogImageUrl(ogTitle, ogDescription, resource.thumbnailUrl);

  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: { index: Boolean(resource.isIndexable), follow: true },
    openGraph: {
      type: "article",
      url: canonical,
      title: ogTitle,
      description: ogDescription,
      images: [{ url: image, width: 1200, height: 630, alt: resource.imageAltText || title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

function buildSchema(resource: PublicResource, url: string) {
  const isVideo = resource.resourceType === "VIDEO";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#resource`,
        name: resource.title,
        description: resource.shortDescription,
        url,
        inLanguage: "en-US",
        author: resource.author
          ? { "@type": "Person", name: resource.author }
          : { "@type": "Organization", name: "SamaChitta" },
        datePublished: resource.publishedAt?.toISOString(),
        dateModified: resource.updatedAt.toISOString(),
        image: resource.thumbnailUrl || undefined,
        keywords: [resource.primaryKeyword, ...resource.secondaryKeywords, ...resource.tags].filter(Boolean).join(", "),
        about: { "@type": "Thing", name: resource.category.name },
      },
      {
        "@type": isVideo ? "VideoObject" : "LearningResource",
        name: resource.title,
        description: resource.shortDescription,
        thumbnailUrl: resource.thumbnailUrl || undefined,
        uploadDate: resource.publishedAt?.toISOString(),
        duration: resource.durationSeconds ? `PT${resource.durationSeconds}S` : undefined,
        learningResourceType: resource.resourceType,
        isAccessibleForFree: true,
        url,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Free Resources", item: `${SITE_URL}/free-resources` },
          { "@type": "ListItem", position: 3, name: resource.title, item: url },
        ],
      },
    ],
  };
}

export default async function FreeResourceDetailPage({ params }: { params: Params }) {
  const { slug } = await params;
  const resource = await getResource(slug);
  if (!resource) notFound();

  const [session, cookieStore] = await Promise.all([getSession(), cookies()]);
  const userId = session?.userId ?? null;
  const studentId = session?.role === "CUSTOMER" ? session.userId : null;
  const visitorId = validateResourceVisitorId(cookieStore.get(RESOURCE_VISITOR_COOKIE)?.value);
  const progressKey = { studentId_resourceId: { studentId: studentId ?? "", resourceId: resource.id } };

  const [userLike, related, courseRecommendations, progress, guestLike] = await Promise.all([
    userId
      ? prisma.resourceLike.findUnique({
          where: { studentId_resourceId: { studentId: userId, resourceId: resource.id } },
          select: { id: true },
        })
      : null,
    prisma.freeResource.findMany({
      where: { status: "PUBLISHED", categoryId: resource.category.id, id: { not: resource.id } },
      select: publicResourceSelect(),
      orderBy: [{ isFeatured: "desc" }, { publishedAt: "desc" }],
      take: 4,
    }),
    prisma.course.findMany({
      where: { isPublished: true, isArchived: false },
      select: { title: true, slug: true, subtitle: true, imageUrl: true },
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: 3,
    }),
    studentId && resource.resourceType === "VIDEO"
      ? prisma.resourceVideoProgress.findUnique({ where: progressKey, select: { progressSeconds: true } })
      : null,
    visitorId
      ? prisma.resourceLike.findFirst({
          where: { resourceId: resource.id, anonymousVisitorId: visitorId },
          select: { id: true },
        })
      : null,
  ]);

  const relatedLikedRows = related.length && (userId || visitorId)
    ? await prisma.resourceLike.findMany({
        where: {
          resourceId: { in: related.map((item) => item.id) },
          ...resourceLikeIdentityFilter(userId, visitorId),
        },
        select: { resourceId: true },
      })
    : [];
  const relatedLikedIds = new Set(relatedLikedRows.map((row) => row.resourceId));
  const detail = { ...serializeResource(resource), liked: Boolean(userLike || guestLike) } as ResourceDetailData;
  const relatedCards = related.map((item) => ({ ...serializeResource(item), liked: relatedLikedIds.has(item.id) })) as ResourceCardData[];

  return (
    <>
      <JsonLd data={buildSchema(resource, resourceUrl(resource.slug))} />
      <ResourceDetailClient
        resource={detail}
        related={relatedCards}
        courseRecommendations={courseRecommendations}
        isAuthenticated={Boolean(studentId)}
        initialProgress={progress?.progressSeconds ?? 0}
      />
    </>
  );
}