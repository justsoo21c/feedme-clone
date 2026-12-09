import { assertPublicHost, UnsafeUrlError } from "./public-url";

export class FetchFailedError extends Error {}

export const FETCH_TIMEOUT_MS = 10_000;
export const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;
const MAX_REDIRECTS = 5;

type Options = {
  fetchImpl?: typeof fetch;
  assertHost?: (hostname: string) => Promise<void>;
  timeoutMs?: number;
  maxBytes?: number;
};

/** 공개 http(s) 페이지의 HTML을 가져온다. 리다이렉트마다 호스트를 다시 검사한다. */
export async function fetchHtml(
  url: URL,
  {
    fetchImpl = fetch,
    assertHost = assertPublicHost,
    timeoutMs = FETCH_TIMEOUT_MS,
    maxBytes = MAX_RESPONSE_BYTES,
  }: Options = {},
): Promise<string> {
  const signal = AbortSignal.timeout(timeoutMs);
  let current = url;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertHost(current.hostname);

    let response: Response;
    try {
      response = await fetchImpl(current, {
        redirect: "manual",
        signal,
        headers: {
          accept: "text/html,application/xhtml+xml",
          "user-agent": "Mozilla/5.0 (compatible; UrlToMarkdown/1.0)",
        },
      });
    } catch (error) {
      if (error instanceof UnsafeUrlError) throw error;
      console.error("fetchHtml: request failed", current.href, error);
      throw new FetchFailedError("페이지를 가져오지 못했습니다.");
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location) throw new FetchFailedError("리다이렉트 위치가 없습니다.");
      let next: URL;
      try {
        next = new URL(location, current);
      } catch {
        throw new FetchFailedError("리다이렉트 위치가 올바르지 않습니다.");
      }
      if (next.protocol !== "http:" && next.protocol !== "https:") {
        throw new UnsafeUrlError("http 또는 https 주소만 사용할 수 있습니다.");
      }
      current = next;
      continue;
    }

    if (!response.ok) {
      console.error("fetchHtml: HTTP error", current.href, response.status);
      throw new FetchFailedError(`HTTP ${response.status}`);
    }
    return readLimitedText(response, maxBytes);
  }

  throw new FetchFailedError("리다이렉트가 너무 많습니다.");
}

async function readLimitedText(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new FetchFailedError("응답이 너무 큽니다.");
      }
      chunks.push(value);
    }
  } catch (error) {
    if (error instanceof FetchFailedError) throw error;
    throw new FetchFailedError("응답을 읽지 못했습니다.");
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
