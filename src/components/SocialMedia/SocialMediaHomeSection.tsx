import SocialMediaSection, {
  type PublicPost,
  type PublicSettings,
  type SocialPlatform,
} from "@/components/SocialMedia/SocialMediaSection";
import SectionRetryButton from "@/components/common/SectionRetryButton";
import { getHomepageSocialMedia } from "@/lib/homepage-data";

export default async function SocialMediaHomeSection() {
  let data: Awaited<ReturnType<typeof getHomepageSocialMedia>> | null = null;
  try {
    data = await getHomepageSocialMedia();
  } catch (error) {
    console.error("Homepage social media failed to load", error);
  }

  if (!data) {
    return (
      <section className="section sectionLight" aria-labelledby="social-load-error">
        <div className="container">
          <div className="sectionHeader">
            <h2 id="social-load-error" className="sectionTitle">
              Stay Connected. Stay Inspired.
            </h2>
            <p className="sectionSubtitle">
              Social media posts could not be loaded right now.
            </p>
            <SectionRetryButton />
          </div>
        </div>
      </section>
    );
  }

  const settings: PublicSettings = data.settings;
  const youtubePosts: PublicPost[] = data.youtubePosts.map((post) => ({
    ...post,
    platform: post.platform as SocialPlatform,
  }));
  const instagramPosts: PublicPost[] = data.instagramPosts.map((post) => ({
    ...post,
    platform: post.platform as SocialPlatform,
  }));

  if (
    !settings.isSectionEnabled ||
    (youtubePosts.length === 0 && instagramPosts.length === 0)
  ) {
    return null;
  }

  return (
    <SocialMediaSection
      initialData={{ settings, youtubePosts, instagramPosts }}
    />
  );
}
