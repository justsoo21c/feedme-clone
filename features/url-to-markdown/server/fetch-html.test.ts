import { describe, expect, test, vi } from "vitest";

import { fetchHtml, FetchFailedError } from "./fetch-html";
import { UnsafeUrlError } from "./public-url";

const ok = () => Promise.resolve();
const html = (body: string, init?: ResponseInit) => new Response(body, init);

describe("fetchHtml", () => {
  test("본문 HTML을 돌려준다", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(html("<p>hi</p>"));
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost: ok }),
    ).resolves.toBe("<p>hi</p>");
  });

  test("HTTP 오류는 FetchFailedError다", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(html("no", { status: 403 }));
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost: ok }),
    ).rejects.toThrow(FetchFailedError);
  });

  test("네트워크 오류와 시간 초과는 FetchFailedError다", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost: ok }),
    ).rejects.toThrow(FetchFailedError);
  });

  test("리다이렉트 대상도 호스트를 다시 검사한다", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        html("", { status: 302, headers: { location: "http://169.254.169.254/" } }),
      );
    const assertHost = vi.fn(async (host: string) => {
      if (host === "169.254.169.254") throw new UnsafeUrlError("blocked");
    });
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost }),
    ).rejects.toThrow(UnsafeUrlError);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  test("정상 리다이렉트는 따라간다", async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(html("", { status: 301, headers: { location: "/next" } }))
      .mockResolvedValueOnce(html("done"));
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost: ok }),
    ).resolves.toBe("done");
  });

  test("응답 크기 상한을 넘으면 실패한다", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(html("x".repeat(100)));
    await expect(
      fetchHtml(new URL("https://a.test/"), { fetchImpl, assertHost: ok, maxBytes: 10 }),
    ).rejects.toThrow(FetchFailedError);
  });
});
