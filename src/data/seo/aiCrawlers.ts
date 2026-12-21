export type AiCrawlerPurpose = "search" | "user-fetch" | "training" | "product-control";
export type AiPlatformId = "openai" | "google" | "google-ai-overviews" | "gemini" | "perplexity" | "microsoft" | "anthropic";

export type AiCrawlerDefinition = {
  token: string;
  platform: AiPlatformId;
  platformName: string;
  purpose: AiCrawlerPurpose;
  robotsToken: string;
  documentationUrl: string;
  ipVerificationUrl?: string;
  ipVerification: "published-ip-ranges" | "reverse-dns-or-published-ranges" | "not-an-http-crawler";
  visibility: "search-index" | "user-requested-retrieval" | "training-control" | "search-index-control";
  note: string;
};

export const AI_CRAWLERS: AiCrawlerDefinition[] = [
  { token: "OAI-SearchBot", platform: "openai", platformName: "ChatGPT Search", purpose: "search", robotsToken: "OAI-SearchBot", documentationUrl: "https://developers.openai.com/api/docs/bots", ipVerificationUrl: "https://openai.com/searchbot.json", ipVerification: "published-ip-ranges", visibility: "search-index", note: "OpenAI says this crawler supports search results; allow/disallow is separate from GPTBot." },
  { token: "ChatGPT-User", platform: "openai", platformName: "ChatGPT", purpose: "user-fetch", robotsToken: "ChatGPT-User", documentationUrl: "https://developers.openai.com/api/docs/bots", ipVerificationUrl: "https://openai.com/chatgpt-user.json", ipVerification: "published-ip-ranges", visibility: "user-requested-retrieval", note: "User-initiated fetcher, not an automatic search crawler; OpenAI says robots.txt may not apply to these requests." },
  { token: "GPTBot", platform: "openai", platformName: "OpenAI model training", purpose: "training", robotsToken: "GPTBot", documentationUrl: "https://developers.openai.com/api/docs/bots", ipVerificationUrl: "https://openai.com/gptbot.json", ipVerification: "published-ip-ranges", visibility: "training-control", note: "Training crawler. The site keeps it disallowed unless the separate training-crawler setting is explicitly enabled." },
  { token: "Googlebot", platform: "google", platformName: "Google Search / AI Overviews", purpose: "search", robotsToken: "Googlebot", documentationUrl: "https://developers.google.com/crawling/docs/crawlers-fetchers/overview-google-crawlers", ipVerificationUrl: "https://developers.google.com/static/search/apis/ipranges/googlebot.json", ipVerification: "published-ip-ranges", visibility: "search-index", note: "Google AI Overviews use Google's search systems; Google documents no separate AI Overview crawler or independent AI Overview metrics here." },
  { token: "Google-Extended", platform: "google", platformName: "Google product control", purpose: "product-control", robotsToken: "Google-Extended", documentationUrl: "https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers", ipVerification: "not-an-http-crawler", visibility: "search-index-control", note: "Robots product-control token, not a distinct HTTP crawler. Do not count it as crawler activity." },
  { token: "Bingbot", platform: "microsoft", platformName: "Microsoft Copilot / Bing Search", purpose: "search", robotsToken: "Bingbot", documentationUrl: "https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0", ipVerification: "reverse-dns-or-published-ranges", visibility: "search-index", note: "Bing's search crawler; Copilot discovery is not separately observable from crawler access." },
  { token: "PerplexityBot", platform: "perplexity", platformName: "Perplexity Search", purpose: "search", robotsToken: "PerplexityBot", documentationUrl: "https://docs.perplexity.ai/guides/bots", ipVerificationUrl: "https://www.perplexity.ai/perplexitybot.json", ipVerification: "published-ip-ranges", visibility: "search-index", note: "Perplexity says this bot supports search and is not used to train foundation models." },
  { token: "Perplexity-User", platform: "perplexity", platformName: "Perplexity", purpose: "user-fetch", robotsToken: "Perplexity-User", documentationUrl: "https://docs.perplexity.ai/guides/bots", ipVerificationUrl: "https://www.perplexity.ai/perplexity-user.json", ipVerification: "published-ip-ranges", visibility: "user-requested-retrieval", note: "User-requested fetcher; Perplexity documents that it generally ignores robots.txt for the user-triggered request." },
  { token: "Claude-SearchBot", platform: "anthropic", platformName: "Claude Search", purpose: "search", robotsToken: "Claude-SearchBot", documentationUrl: "https://support.claude.com/en/articles/8896518-about-claude-s-web-crawler", ipVerificationUrl: "https://claude.com/crawling/bots.json", ipVerification: "published-ip-ranges", visibility: "search-index", note: "Anthropic's search crawler. Robots access does not prove indexing or citations." },
  { token: "Claude-User", platform: "anthropic", platformName: "Claude", purpose: "user-fetch", robotsToken: "Claude-User", documentationUrl: "https://support.claude.com/en/articles/8896518-about-claude-s-web-crawler", ipVerificationUrl: "https://claude.com/crawling/bots.json", ipVerification: "published-ip-ranges", visibility: "user-requested-retrieval", note: "Fetches pages in response to user requests; not equivalent to search-index activity." },
  { token: "ClaudeBot", platform: "anthropic", platformName: "Anthropic model training", purpose: "training", robotsToken: "ClaudeBot", documentationUrl: "https://support.claude.com/en/articles/8896518-about-claude-s-web-crawler", ipVerificationUrl: "https://claude.com/crawling/bots.json", ipVerification: "published-ip-ranges", visibility: "training-control", note: "Training crawler. Kept disallowed unless training permissions are explicitly enabled." },
];

export const AI_PLATFORMS = [
  { id: "openai", name: "ChatGPT Search", docs: "https://developers.openai.com/api/docs/bots" },
  { id: "google-ai-overviews", name: "Google AI Overviews", docs: "https://developers.google.com/search/docs/appearance/ai-features" },
  { id: "gemini", name: "Gemini", docs: "https://developers.google.com/crawling/docs/crawlers-fetchers/overview-google-crawlers" },
  { id: "perplexity", name: "Perplexity", docs: "https://docs.perplexity.ai/guides/bots" },
  { id: "microsoft", name: "Microsoft Copilot", docs: "https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0" },
  { id: "anthropic", name: "Claude Search", docs: "https://support.claude.com/en/articles/8896518-about-claude-s-web-crawler" },
] as const;
