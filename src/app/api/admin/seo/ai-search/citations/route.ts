import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const inputSchema = z.object({
  queryId: z.string().min(1),
  platform: z.enum(["ChatGPT Search", "Google AI Overviews", "Gemini", "Perplexity", "Microsoft Copilot", "Claude Search"]),
  brandMentioned: z.boolean(),
  siteCited: z.boolean(),
  citedUrl: z.string().url().max(1000).optional().or(z.literal("")),
  evidence: z.string().trim().min(12).max(4000),
  modelInterface: z.string().trim().max(200).optional(),
  searchLocation: z.string().trim().max(120).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const observations = await prisma.aiCitationObservation.findMany({
    orderBy: { observedAt: "desc" }, take: 100,
    include: { query: { select: { query: true } } },
  });
  return NextResponse.json({ observations: observations.map(({ query, ...item }) => ({ ...item, query: query.query })) }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const parsed = inputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid citation observation.", details: parsed.error.flatten() }, { status: 400 });
  const input = parsed.data;
  if (input.siteCited && !input.citedUrl) return NextResponse.json({ error: "A cited URL is required when the site is marked cited." }, { status: 400 });
  const query = await prisma.aiSearchQuery.findFirst({ where: { id: input.queryId, enabled: true }, select: { id: true } });
  if (!query) return NextResponse.json({ error: "Search query not found." }, { status: 404 });
  const observation = await prisma.aiCitationObservation.create({
    data: {
      queryId: query.id,
      platform: input.platform,
      method: "MANUAL_CONSUMER_OBSERVATION",
      brandMentioned: input.brandMentioned,
      siteCited: input.siteCited,
      citedUrl: input.citedUrl || null,
      evidence: input.evidence,
      modelInterface: input.modelInterface || null,
      searchLocation: input.searchLocation || null,
    },
  });
  return NextResponse.json({ observation }, { status: 201 });
}
