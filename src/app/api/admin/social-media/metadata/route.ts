import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { parseInstagramUrl } from "@/lib/social/parser";
import { fetchInstagramMetadata } from "@/lib/social/instagram-metadata";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || session.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { postUrl, title } = await req.json();
    if (!postUrl || !parseInstagramUrl(postUrl)) {
      return NextResponse.json({ error: "Invalid Instagram URL." }, { status: 400 });
    }

    const meta = await fetchInstagramMetadata(postUrl, title || "SamaChitta");
    return NextResponse.json(meta);
  } catch {
    return NextResponse.json(
      { error: "Failed to fetch Instagram metadata." },
      { status: 500 }
    );
  }
}
