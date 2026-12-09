import { describe, expect, test } from "vitest";

import { htmlToMarkdown, NoContentError } from "./convert";

const page = (head: string, body: string) =>
  `<!doctype html><html><head><title>t</title>${head}</head><body>${body}</body></html>`;

describe("htmlToMarkdown", () => {
  test("제목, 저자, Markdown 본문을 추출한다", async () => {
    const html = page(
      '<meta name="author" content="Jane Doe"><meta property="og:title" content="My Post">',
      `<article><h1>My Post</h1><p>${"Hello world, this is a real paragraph of text. ".repeat(20)}</p><h2>Sub</h2><p>More text here for the body.</p></article>`,
    );
    const result = await htmlToMarkdown(html, "https://blog.test/post");
    expect(result.title).toBe("My Post");
    expect(result.author).toBe("Jane Doe");
    expect(result.markdown).toContain("Hello world");
    expect(result.markdown).toContain("## Sub");
  });

  test("저자가 없으면 빈 문자열이다", async () => {
    const html = page("", "<article><h1>Example</h1><p>This domain is for use in illustrative examples in documents.</p></article>");
    const result = await htmlToMarkdown(html, "https://example.test/");
    expect(result.author).toBe("");
    expect(result.markdown).toContain("illustrative");
  });

  test("본문이 없으면 NoContentError다", async () => {
    await expect(
      htmlToMarkdown(page("", ""), "https://empty.test/"),
    ).rejects.toThrow(NoContentError);
  });
});
