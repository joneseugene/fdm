import { NextResponse, type NextRequest } from "next/server";

import { DEFAULT_TRANSLATION, translationById } from "@/features/bible/books";
import { searchBible } from "@/features/bible/server";
import { logger } from "@/server/core/logger";

/**
 * GET /api/bible/search?t=BSB&q=faith+hope&page=1&testament=NT
 * Public and read-only. Answers are the same for everyone, so the CDN caches
 * them for a day.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const translation = translationById(params.get("t") ?? DEFAULT_TRANSLATION);
  const query = (params.get("q") ?? "").trim().slice(0, 100);
  const page = Math.min(200, Math.max(1, Number(params.get("page")) || 1));
  const testament = params.get("testament");

  if (!translation) return NextResponse.json({ error: "Unknown translation" }, { status: 400 });
  if (query.length < 2) return NextResponse.json({ error: "Type at least 2 letters" }, { status: 400 });

  try {
    const result = await searchBible(translation, query, page, testament === "OT" || testament === "NT" ? testament : undefined);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    });
  } catch (error) {
    logger.error("Bible search failed", { translation: translation.id, message: (error as Error)?.message });
    return NextResponse.json({ error: "Search is unavailable right now. Try again in a moment." }, { status: 503 });
  }
}
