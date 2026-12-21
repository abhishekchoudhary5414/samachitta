import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  const protectedPaths = [
    "/admin",
    "/coach",
    "/dashboard",
    "/api/",
    "/checkout",
    "/payment/",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/assessment/mental-wellness/result/",
  ];
  const searchAgents = ["Googlebot", "Bingbot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Applebot"];
  const trainingAgentsAllowed = process.env.ALLOW_AI_TRAINING_CRAWLERS === "true";

  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: protectedPaths },
      { userAgent: searchAgents, allow: "/", disallow: protectedPaths },
      ...(trainingAgentsAllowed
        ? [{ userAgent: ["GPTBot", "Google-Extended", "ClaudeBot"], allow: "/", disallow: protectedPaths }]
        : [{ userAgent: ["GPTBot", "Google-Extended", "ClaudeBot"], disallow: "/" }]),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
