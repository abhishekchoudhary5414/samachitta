export interface ParsedSocialUrl {
  platform: "youtube" | "instagram";
  externalPostId: string;
  postType: "video" | "short" | "reel" | "image" | "carousel";
  embedUrl: string | null;
  thumbnailUrl: string | null;
}

export function parseYouTubeUrl(rawUrl: string): ParsedSocialUrl | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (!["youtube.com", "m.youtube.com", "youtu.be"].includes(host)) {
      return null;
    }

    let videoId = "";
    let postType: "video" | "short" = "video";

    if (host === "youtu.be") {
      videoId = url.pathname.slice(1).split("/")[0] || "";
    } else if (url.pathname.startsWith("/shorts/")) {
      videoId = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
      postType = "short";
    } else if (url.pathname.startsWith("/embed/")) {
      videoId = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
    } else {
      videoId = url.searchParams.get("v") || "";
    }

    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return null;
    }

    return {
      platform: "youtube",
      externalPostId: videoId,
      postType,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    };
  } catch {
    return null;
  }
}

export function parseInstagramUrl(rawUrl: string): ParsedSocialUrl | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host !== "instagram.com") {
      return null;
    }

    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;

    const kind = parts[0];
    const code = parts[1];
    if (!["p", "reel", "tv"].includes(kind) || !/^[a-zA-Z0-9_-]{4,40}$/.test(code)) {
      return null;
    }

    return {
      platform: "instagram",
      externalPostId: code,
      postType: kind === "reel" ? "reel" : "image",
      embedUrl: `https://www.instagram.com/${kind}/${code}/embed`,
      thumbnailUrl: null,
    };
  } catch {
    return null;
  }
}
