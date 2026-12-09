import { Defuddle } from "defuddle/node";
import { JSDOM, VirtualConsole } from "jsdom";

import { fetchHtml } from "./fetch-html";
import { parseHttpUrl } from "./public-url";

import type { ConvertedPage } from "../types";

export class NoContentError extends Error {}


/** 가져온 HTML을 JSDOM과 URL로 defuddle에 넘겨 본문 Markdown을 만든다. */
export async function htmlToMarkdown(html: string, url: string): Promise<ConvertedPage> {
  // 페이지의 CSS 파싱 경고가 서버 로그를 채우지 않도록 콘솔을 비운다.
  const dom = new JSDOM(html, { url, virtualConsole: new VirtualConsole() });
  try {
    const result = await Defuddle(dom, url, { markdown: true });
    const markdown = (result.content ?? "").trim();
    if (!markdown) throw new NoContentError("본문이 비어 있습니다.");
    return {
      title: result.title ?? "",
      author: result.author ?? "",
      site: result.site ?? "",
      wordCount: result.wordCount ?? 0,
      markdown,
    };
  } finally {
    dom.window.close();
  }
}

export async function convertUrl(input: string): Promise<ConvertedPage> {
  const url = parseHttpUrl(input);
  const html = await fetchHtml(url);
  return htmlToMarkdown(html, url.href);
}
