CREATE TABLE "SocialMediaPost" (
  "id" TEXT NOT NULL,
  "platform" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "postUrl" TEXT NOT NULL,
  "externalPostId" TEXT,
  "postType" TEXT NOT NULL DEFAULT 'video',
  "embedUrl" TEXT,
  "thumbnailUrl" TEXT,
  "thumbnailDriveFileId" TEXT,
  "thumbnailSource" TEXT NOT NULL DEFAULT 'automatic',
  "isFeatured" BOOLEAN NOT NULL DEFAULT false,
  "showOnHomepage" BOOLEAN NOT NULL DEFAULT true,
  "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
  "displayOrder" INTEGER NOT NULL DEFAULT 0,
  "clickCount" INTEGER NOT NULL DEFAULT 0,
  "publishedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
  "createdBy" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SocialMediaPost_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "SocialMediaPost_postUrl_key" ON "SocialMediaPost"("postUrl");
CREATE INDEX "SocialMediaPost_platform_status_idx" ON "SocialMediaPost"("platform", "status");
CREATE INDEX "SocialMediaPost_showOnHomepage_displayOrder_idx" ON "SocialMediaPost"("showOnHomepage", "displayOrder");

CREATE TABLE "SocialMediaSettings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "youtubeChannelUrl" TEXT,
  "instagramProfileUrl" TEXT,
  "sectionHeading" TEXT NOT NULL DEFAULT 'Stay Connected. Stay Inspired.',
  "sectionDescription" TEXT NOT NULL DEFAULT 'Explore our latest videos, helpful insights and inspiring moments. Connect with us beyond our website.',
  "maxPosts" INTEGER NOT NULL DEFAULT 8,
  "defaultFilter" TEXT NOT NULL DEFAULT 'all',
  "isSectionEnabled" BOOLEAN NOT NULL DEFAULT true,
  "isYoutubeEnabled" BOOLEAN NOT NULL DEFAULT true,
  "isInstagramEnabled" BOOLEAN NOT NULL DEFAULT true,
  "isAutoplayEnabled" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "SocialMediaSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SocialMediaAnalytics" (
  "id" TEXT NOT NULL,
  "postId" TEXT NOT NULL,
  "visitorId" TEXT,
  "eventType" TEXT NOT NULL,
  "pagePath" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SocialMediaAnalytics_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "SocialMediaAnalytics_postId_eventType_idx" ON "SocialMediaAnalytics"("postId", "eventType");
CREATE INDEX "SocialMediaAnalytics_createdAt_idx" ON "SocialMediaAnalytics"("createdAt");
ALTER TABLE "SocialMediaAnalytics" ADD CONSTRAINT "SocialMediaAnalytics_postId_fkey" FOREIGN KEY ("postId") REFERENCES "SocialMediaPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;
