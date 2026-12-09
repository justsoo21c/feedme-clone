import { convertUrl, NoContentError } from "@/features/url-to-markdown/server/convert";
import { FetchFailedError } from "@/features/url-to-markdown/server/fetch-html";
import { HostNotFoundError, UnsafeUrlError } from "@/features/url-to-markdown/server/public-url";

export const runtime = "nodejs";

function fail(error: "invalid_url" | "fetch_failed" | "no_content", status: number) {
  return Response.json({ error }, { status });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const url = typeof body?.url === "string" ? body.url : "";

  try {
    return Response.json(await convertUrl(url));
  } catch (error) {
    if (error instanceof UnsafeUrlError) return fail("invalid_url", 400);
    if (error instanceof NoContentError) return fail("no_content", 422);
    if (error instanceof FetchFailedError || error instanceof HostNotFoundError) {
      return fail("fetch_failed", 502);
    }
    console.error("convert failed", error);
    return fail("fetch_failed", 502);
  }
}
