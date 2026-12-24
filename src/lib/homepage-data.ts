import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export const HOMEPAGE_CATEGORIES_TAG = "homepage-course-categories";
export const HOMEPAGE_SOCIAL_TAG = "homepage-social-media";
export const HOMEPAGE_COACHES_TAG = "homepage-life-coaches";

export const getHomepageCoaches = unstable_cache(
  async () =>
    prisma.lifeCoach.findMany({
      where: { status: "ACTIVE" },
      orderBy: { createdAt: "asc" },
      take: 4,
      select: {
        id: true,
        designation: true,
        shortBio: true,
        profileImage: true,
        experienceYears: true,
        specializations: true,
        languages: true,
        studentsGuided: true,
        user: { select: { name: true, email: true } },
        courses: { select: { course: { select: { title: true } } } },
        _count: { select: { assignments: true } },
      },
    }),
  ["homepage-life-coaches-v1"],
  { revalidate: 900, tags: [HOMEPAGE_COACHES_TAG] },
);

export const getHomepageCategories = unstable_cache(
  async () =>
    prisma.courseCategory.findMany({
      where: { isPublished: true },
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        slug: true,
        shortDescription: true,
        imageUrl: true,
        imageAlt: true,
        isFeatured: true,
        _count: { select: { courses: true } },
      },
    }),
  ["homepage-course-categories-v1"],
  { revalidate: 900, tags: [HOMEPAGE_CATEGORIES_TAG] },
);

const getCachedHomepageSocialMedia = unstable_cache(
  async () => {
    const settings = await prisma.socialMediaSettings.findUnique({
      where: { id: "default" },
      select: {
        youtubeChannelUrl: true,
        instagramProfileUrl: true,
        sectionHeading: true,
        sectionDescription: true,
        isSectionEnabled: true,
        isYoutubeEnabled: true,
        isInstagramEnabled: true,
      },
    });

    const publicSettings = settings ?? {
      youtubeChannelUrl: null,
      instagramProfileUrl: null,
      sectionHeading: "Stay Connected. Stay Inspired.",
      sectionDescription:
        "Explore our latest videos, helpful insights and inspiring moments. Connect with us beyond our website.",
      isSectionEnabled: true,
      isYoutubeEnabled: true,
      isInstagramEnabled: true,
    };

    if (!publicSettings.isSectionEnabled) {
      return { settings: publicSettings, youtubePosts: [], instagramPosts: [] };
    }

    const [youtubePosts, instagramPosts] = await Promise.all([
      publicSettings.isYoutubeEnabled
        ? prisma.socialMediaPost.findMany({
            where: {
              status: "PUBLISHED",
              showOnHomepage: true,
              platform: "youtube",
            },
            orderBy: [
              { isFeatured: "desc" },
              { displayOrder: "asc" },
              { createdAt: "desc" },
            ],
            take: 4,
            select: {
              id: true,
              platform: true,
              title: true,
              description: true,
              postUrl: true,
              postType: true,
              embedUrl: true,
              thumbnailUrl: true,
            },
          })
        : Promise.resolve([]),
      publicSettings.isInstagramEnabled
        ? prisma.socialMediaPost.findMany({
            where: {
              status: "PUBLISHED",
              showOnHomepage: true,
              platform: "instagram",
            },
            orderBy: [
              { isFeatured: "desc" },
              { displayOrder: "asc" },
              { createdAt: "desc" },
            ],
            take: 4,
            select: {
              id: true,
              platform: true,
              title: true,
              description: true,
              postUrl: true,
              postType: true,
              embedUrl: true,
              thumbnailUrl: true,
            },
          })
        : Promise.resolve([]),
    ]);

    return { settings: publicSettings, youtubePosts, instagramPosts };
  },
  ["homepage-social-media-v1"],
  { revalidate: 1800, tags: [HOMEPAGE_SOCIAL_TAG] },
);

export async function getHomepageSocialMedia() {
  return getCachedHomepageSocialMedia();
}
