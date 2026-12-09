export const PROMPT_PRESETS = ["요약해줘", "한국어로 번역해줘", "쉽게 설명해줘"] as const;
export const CUSTOM_PROMPT = "직접 입력";

export type LlmTarget = { name: string; url: string };

export const LLM_TARGETS: LlmTarget[] = [
  { name: "ChatGPT", url: "https://chatgpt.com/" },
  { name: "Claude", url: "https://claude.ai/new" },
];

/** 프롬프트가 있으면 `프롬프트 + 빈 줄 + 본문`, 없으면 본문만 돌려준다. */
export function composeClipboardText(prompt: string, markdown: string): string {
  const trimmed = prompt.trim();
  return trimmed ? `${trimmed}\n\n${markdown}` : markdown;
}

/** 페이지 제목으로 파일명을 만들고, 제목이 없으면 도메인을 쓴다. */
export function markdownFileName(title: string, pageUrl: string): string {
  const fromTitle = title
    .replace(/[\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim();
  if (fromTitle) return `${fromTitle}.md`;

  let host = "";
  try {
    host = new URL(pageUrl).hostname;
  } catch {}
  return `${host || "page"}.md`;
}
