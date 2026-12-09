import { expect, test } from "vitest";

import { composeClipboardText, markdownFileName } from "./prompt";

test("프롬프트가 없으면 본문만 담는다", () => {
  expect(composeClipboardText("", "# 본문")).toBe("# 본문");
  expect(composeClipboardText("   ", "# 본문")).toBe("# 본문");
});

test("프롬프트와 본문 사이는 빈 줄 하나다", () => {
  expect(composeClipboardText("요약해줘", "# 본문")).toBe("요약해줘\n\n# 본문");
});

test("파일명은 제목에서 만들고 금지 문자를 걷어낸다", () => {
  expect(markdownFileName("File over app", "https://stephango.com/x")).toBe("File over app.md");
  expect(markdownFileName('a/b: c?"', "https://x.test")).toBe("a b c.md");
});

test("제목이 없으면 도메인을 쓴다", () => {
  expect(markdownFileName("", "https://example.com/a")).toBe("example.com.md");
});
