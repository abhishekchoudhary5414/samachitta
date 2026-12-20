import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/coach", "/dashboard", "/api/", "/checkout", "/payment/", "/login", "/register", "/forgot-password", "/reset-password", "/assessment/mental-wellness/result/"] },
      { userAgent: "Googlebot", allow: "/" },
      { userAgent: "Bingbot", allow: "/" },
      { userAgent: "OAI-SearchBot", allow: "/" },
      { userAgent: "ChatGPT-User", allow: "/" },
      { userAgent: "PerplexityBot", allow: "/" },
      { userAgent: "Claude-SearchBot", allow: "/" },
      { userAgent: "Applebot", allow: "/" },
      ...((process.env.ALLOW_AI_TRAINING_CRAWLERS === "true") ? [] : [
        { userAgent: "GPTBot", disallow: "/" },
        { userAgent: "Google-Extended", disallow: "/" },
        { userAgent: "ClaudeBot", disallow: "/" },
      ]),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
