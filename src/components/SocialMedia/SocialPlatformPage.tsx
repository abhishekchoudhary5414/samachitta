"use client";

import { useCallback, useEffect, useState } from "react";
import { Sprout } from "lucide-react";
import Breadcrumb from "@/components/common/Breadcrumb";
import {
  LandscapeScene,
  PostGrid,
  PostGridSkeleton,
  PublicPost,
  SkyScene,
  SocialPlatform,
  VideoModal,
} from "./SocialMediaSection";
import styles from "./SocialMediaSection.module.css";

const PAGE_SIZE = 8;

export default function SocialPlatformPage({
  platform,
  heading,
  description,
}: {
  platform: SocialPlatform;
  heading: string;
  description: string;
}) {
  const [posts, setPosts] = useState<PublicPost[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeVideo, setActiveVideo] = useState<PublicPost | null>(null);

  const loadPosts = useCallback(
    async (offset: number, append: boolean) => {
      append ? setLoadingMore(true) : setLoading(true);
      try {
        const res = await fetch(`/api/social-media?platform=${platform}&limit=${PAGE_SIZE}&offset=${offset}`);
        if (!res.ok) return;
        const data = await res.json();
        const incoming: PublicPost[] = data.posts ?? [];
        setPosts((prev) => (append ? [...prev, ...incoming] : incoming));
        setTotal(data.total ?? 0);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [platform]
  );

  useEffect(() => {
    loadPosts(0, false);
  }, [loadPosts]);

  const closeVideo = useCallback(() => setActiveVideo(null), []);
  const remaining = total - posts.length;

  return (
    <section className={styles.section}>
      <SkyScene />

      <div className={`container ${styles.content}`}>
        {/* <Breadcrumb
          items={[{ label: "Home", href: "/" }, { label: platform === "youtube" ? "YouTube" : "Instagram" }]}
        /> */}

        <div className={styles.header}>
          <span className={styles.ornament} aria-hidden="true">
            <Sprout size={24} />
          </span>
          <h1 className={styles.heading}>{heading}</h1>
          <p className={styles.desc}>{description}</p>
        </div>

        {loading ? (
          <PostGridSkeleton count={PAGE_SIZE / 2} />
        ) : posts.length === 0 ? (
          <p className={styles.state}>No posts published yet.</p>
        ) : (
          <>
            <PostGrid posts={posts} pagePath={`/${platform}`} onPlay={setActiveVideo} />

            {remaining > 0 && (
              <div className={styles.ctaRow}>
                <button
                  type="button"
                  className="btnPrimary"
                  disabled={loadingMore}
                  onClick={() => loadPosts(posts.length, true)}
                >
                  {loadingMore ? "Loading..." : `Show more (${remaining} remaining)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <LandscapeScene />
      <VideoModal post={activeVideo} onClose={closeVideo} />
    </section>
  );
}