import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { getGoogleAccessToken } from "@/lib/google/calendar";
import { deleteBlogImageFromDrive } from "@/lib/google/drive";
import { resourceThumbnailUrl } from "@/lib/free-resource-presentation";

function extractDriveFileId(url: string | null): string | null {
  if (!url) return null;
  const blogImgMatch = url.match(/\/api\/blogs\/image\/([^/?#]+)/);
  if (blogImgMatch) return blogImgMatch[1];
  const proxyMatch = url.match(/\/api\/media\/drive\/([^/?#]+)/);
  if (proxyMatch) return proxyMatch[1];
  const idMatch = url.match(/[?&]id=([^&]+)/);
  if (idMatch) return idMatch[1];
  const dMatch = url.match(/\/d\/([^/]+)/);
  if (dMatch) return dMatch[1];
  const resourceImgMatch = url.match(/\/api\/free-resources\/assets\/([^/?#]+)/);
  if (resourceImgMatch) return resourceImgMatch[1];
  return null;
}

export async function GET() {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const accessToken = await getGoogleAccessToken();
    const res = await fetch(
      "https://www.googleapis.com/drive/v3/about?fields=storageQuota,user",
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json(
        { error: `Failed to fetch Google Drive quota: ${errText}` },
        { status: 500 }
      );
    }

    const about = (await res.json()) as {
      storageQuota?: {
        limit?: string;
        usage?: string;
        usageInDrive?: string;
        usageInDriveTrash?: string;
      };
      user?: {
        displayName?: string;
        emailAddress?: string;
      };
    };

    const [blogImages, categoryImages, courseImages, freeResourceCategories, freeResources, coachProfiles] = await Promise.all([
      prisma.blogImage.findMany({
        orderBy: { createdAt: "desc" },
        take: 24,
        include: {
          blog: { select: { title: true, slug: true } },
        },
      }),
      prisma.courseCategory.findMany({
        where: { imageUrl: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          id: true,
          name: true,
          slug: true,
          imageUrl: true,
          imageAlt: true,
          createdAt: true,
        },
      }),
      prisma.course.findMany({
        where: { imageUrl: { not: "" } },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: {
          id: true,
          title: true,
          slug: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
      prisma.resourceCategory.findMany({
        where: {
          OR: [
            { thumbnailUrl: { not: null } },
            { thumbnailDriveId: { not: null } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: { id: true, name: true, slug: true, thumbnailUrl: true, thumbnailDriveId: true, createdAt: true },
      }),
      prisma.freeResource.findMany({
        where: {
          OR: [
            { thumbnailUrl: { not: null } },
            { thumbnailDriveId: { not: null } },
            { fileDriveId: { not: null } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 24,
        select: { id: true, title: true, slug: true, thumbnailUrl: true, thumbnailDriveId: true, fileDriveId: true, originalFileName: true, mimeType: true, fileSize: true, resourceType: true, createdAt: true },
      }),
      prisma.lifeCoach.findMany({
        where: { profileImage: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: { id: true, profileImage: true, createdAt: true, user: { select: { name: true, email: true } } },
      }),
    ]);

    const combinedImages = [
      ...blogImages.map((img) => ({
        id: img.id,
        source: "blog" as const,
        driveFileId: img.driveFileId,
        imageUrl: img.imageUrl,
        altText: img.altText,
        createdAt: img.createdAt,
        blog: img.blog,
        categoryName: null as string | null,
        courseTitle: null as string | null,
      })),
      ...categoryImages
        .map((cat) => {
          const driveId = extractDriveFileId(cat.imageUrl);
          if (!driveId || !cat.imageUrl) return null;
          return {
            id: cat.id,
            source: "category" as const,
            driveFileId: driveId,
            imageUrl: cat.imageUrl,
            altText: cat.imageAlt || cat.name,
            createdAt: cat.createdAt,
            blog: null,
            categoryName: cat.name,
            courseTitle: null as string | null,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
      ...courseImages
        .map((course) => {
          const driveId = extractDriveFileId(course.imageUrl);
          if (!driveId || !course.imageUrl) return null;
          return {
            id: course.id,
            source: "course" as const,
            driveFileId: driveId,
            imageUrl: course.imageUrl,
            altText: course.title,
            createdAt: course.createdAt,
            blog: null,
            categoryName: null as string | null,
            courseTitle: course.title,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
      ...freeResourceCategories
        .map((frCategory) => {
          const driveId = frCategory.thumbnailDriveId || extractDriveFileId(frCategory.thumbnailUrl);
          const imageUrl = resourceThumbnailUrl(frCategory.thumbnailUrl, driveId);
          if (!driveId || !imageUrl) return null;
          return {
            id: frCategory.id,
            source: "freeResourceCategory" as const,
            driveFileId: driveId,
            imageUrl,
            altText: frCategory.name,
            createdAt: frCategory.createdAt,
            blog: null,
            categoryName: `Free resource category: ${frCategory.name}`,
            courseTitle: null as string | null,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
      ...freeResources.flatMap((fr) => {
        const items = [] as Array<Record<string, unknown> & { id: string; source: string; driveFileId: string; imageUrl: string; altText: string | null; createdAt: Date; blog: null; categoryName: string | null; courseTitle: string | null }>;
        const thumbnailId = fr.thumbnailDriveId || extractDriveFileId(fr.thumbnailUrl);
        const thumbnailUrl = resourceThumbnailUrl(fr.thumbnailUrl, thumbnailId);
        if (thumbnailId && thumbnailUrl) {
          items.push({ id: fr.id, source: "freeResourceThumbnail", driveFileId: thumbnailId, imageUrl: thumbnailUrl, altText: fr.title, createdAt: fr.createdAt, blog: null, categoryName: `Free resource: ${fr.title}`, courseTitle: null });
        }
        if (fr.fileDriveId) {
          items.push({ id: fr.id, source: "freeResourceFile", driveFileId: fr.fileDriveId, imageUrl: thumbnailUrl || "", altText: fr.originalFileName || fr.title, createdAt: fr.createdAt, blog: null, categoryName: `Free resource ${fr.resourceType}: ${fr.title}`, courseTitle: null });
        }
        return items;
      }),
      ...coachProfiles
        .map((coach) => {
          const driveId = extractDriveFileId(coach.profileImage);
          if (!driveId || !coach.profileImage) return null;
          return {
            id: coach.id,
            source: "coachProfile" as const,
            driveFileId: driveId,
            imageUrl: coach.profileImage,
            altText: `${coach.user.name} profile photo`,
            createdAt: coach.createdAt,
            blog: null,
            categoryName: null as string | null,
            courseTitle: null as string | null,
            coachName: coach.user.name,
            coachEmail: coach.user.email,
          };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null),
    ].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    const enrichedImages = await Promise.all(
      combinedImages.map(async (img) => {
        try {
          const metaRes = await fetch(
            `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(
              img.driveFileId
            )}?fields=name,size,mimeType,createdTime`,
            { headers: { Authorization: `Bearer ${accessToken}` } }
          );
          if (metaRes.ok) {
            const meta = (await metaRes.json()) as {
              name?: string;
              size?: string;
              mimeType?: string;
              createdTime?: string;
            };
            return {
              ...img,
              fileName: meta.name || null,
              sizeBytes: Number(meta.size || 0),
              mimeType: meta.mimeType || null,
              uploadedAt: meta.createdTime || img.createdAt.toISOString(),
            };
          }
        } catch {
          // ignore per-file metadata fetch errors
        }
        return {
          ...img,
          fileName: null,
          sizeBytes: 0,
          mimeType: null,
          uploadedAt: img.createdAt.toISOString(),
        };
      })
    );

    const limitBytes = Number(about.storageQuota?.limit || 0);
    const usageBytes = Number(about.storageQuota?.usage || 0);
    const driveBytes = Number(about.storageQuota?.usageInDrive || 0);
    const trashBytes = Number(about.storageQuota?.usageInDriveTrash || 0);
    const availableBytes = Math.max(0, limitBytes - usageBytes);

    return NextResponse.json({
      account: about.user || null,
      quota: {
        limitBytes,
        usageBytes,
        availableBytes,
        driveBytes,
        trashBytes,
      },
      images: enrichedImages,
    });
  } catch (error) {
    console.error("GET /api/admin/drive-storage error:", error);
    return NextResponse.json(
      { error: "Failed to load Google Drive storage details." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id, driveFileId, source } = await req.json();
    if (!id || !driveFileId) {
      return NextResponse.json(
        { error: "Image ID and Drive File ID are required." },
        { status: 400 }
      );
    }

    if (source === "coachProfile") {
      const coach = await prisma.lifeCoach.findUnique({ where: { id }, select: { profileImage: true } });
      if (!coach || extractDriveFileId(coach.profileImage) !== driveFileId) {
        return NextResponse.json({ error: "Coach profile photo not found or has changed." }, { status: 404 });
      }
      await deleteBlogImageFromDrive(driveFileId);
      await prisma.lifeCoach.update({ where: { id }, data: { profileImage: null } });
      revalidateTag("homepage-life-coaches", "max");
      return NextResponse.json({ deleted: true });
    }

    if (source === "coachProfileOrphan") {
      const accessToken = await getGoogleAccessToken();
      let parentIds: string[] = [];
      let currentId = driveFileId;
      let isLifeCoachPhoto = false;

      for (let depth = 0; currentId && depth < 8; depth += 1) {
        const metadataResponse = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(currentId)}?fields=id,name,mimeType,parents,trashed`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        if (!metadataResponse.ok) {
          return NextResponse.json({ error: "Drive file not found." }, { status: 404 });
        }
        const metadata = await metadataResponse.json() as { id: string; name: string; mimeType?: string; parents?: string[]; trashed?: boolean };
        if (metadata.trashed) return NextResponse.json({ error: "Drive file is already in trash." }, { status: 404 });
        if (metadata.mimeType === "application/vnd.google-apps.folder" && metadata.name === "LifeCoaches") {
          isLifeCoachPhoto = true;
          break;
        }
        parentIds = metadata.parents || [];
        currentId = parentIds[0] || "";
      }

      if (!isLifeCoachPhoto) {
        return NextResponse.json({ error: "Refusing to delete a file outside the LifeCoaches Drive folder." }, { status: 400 });
      }
      await deleteBlogImageFromDrive(driveFileId);
      return NextResponse.json({ deleted: true });
    }

    if (source === "freeResourceFile") {
      const resource = await prisma.freeResource.findFirst({
        where: { id, fileDriveId: driveFileId },
        select: { status: true },
      });
      if (!resource) {
        return NextResponse.json({ error: "Resource file not found or has changed." }, { status: 404 });
      }
      if (resource.status === "PUBLISHED") {
        return NextResponse.json(
          { error: "Unpublish this resource or replace its file before deleting it." },
          { status: 409 },
        );
      }
    }

    await deleteBlogImageFromDrive(driveFileId);
    if (source === "category") {
      await prisma.courseCategory.update({ where: { id }, data: { imageUrl: null } });
      revalidateTag("homepage-course-categories", "max");
      revalidateTag("public-courses", "max");
    } else if (source === "course") {
      await prisma.course.update({ where: { id }, data: { imageUrl: "" } });
      revalidateTag("public-courses", "max");
    } else if (source === "freeResourceCategory") {
      await prisma.resourceCategory.update({ where: { id }, data: { thumbnailUrl: null, thumbnailDriveId: null } });
    } else if (source === "freeResourceThumbnail") {
      await prisma.freeResource.update({ where: { id }, data: { thumbnailUrl: null, thumbnailDriveId: null } });
    } else if (source === "freeResourceFile") {
      await prisma.freeResource.update({ where: { id }, data: { fileDriveId: null, originalFileName: null, mimeType: null, fileSize: null, pageCount: null, durationSeconds: null } });
    } else {
      await prisma.blogImage.delete({ where: { id } });
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/admin/drive-storage error:", error);
    return NextResponse.json(
      { error: "Failed to delete image from Google Drive." },
      { status: 500 }
    );
  }
}
