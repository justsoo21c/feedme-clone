import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { UrlToMarkdown } from "./url-to-markdown";

const page = {
  title: "File over app",
  author: "Steph Ango",
  site: "stephango.com",
  wordCount: 376,
  markdown: "## Heading\n\nBody text",
};

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  vi.stubGlobal("open", vi.fn());
});

afterEach(() => vi.unstubAllGlobals());

function mockApi(body: object, status = 200) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status })),
  );
}

async function convert(url = "https://example.com/post") {
  fireEvent.change(screen.getByLabelText("웹 페이지 URL"), { target: { value: url } });
  fireEvent.click(screen.getByRole("button", { name: "변환하기" }));
}

test("입력이 비어 있으면 변환 버튼이 비활성화되고 내보내기는 보이지 않는다", () => {
  render(<UrlToMarkdown />);
  expect(screen.getByRole("button", { name: "변환하기" })).toBeDisabled();
  expect(screen.queryByRole("button", { name: "복사하기" })).not.toBeInTheDocument();
});

test("변환 결과로 제목, 저자, 본문을 보여준다", async () => {
  mockApi(page);
  render(<UrlToMarkdown />);
  await convert();
  expect(await screen.findByText("File over app")).toBeInTheDocument();
  expect(screen.getByText(/Steph Ango/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 2, name: "Heading" })).toBeInTheDocument();
});

test("저자가 없으면 저자 줄 없이 제목만 보인다", async () => {
  mockApi({ ...page, author: "", site: "", wordCount: 0 });
  render(<UrlToMarkdown />);
  await convert();
  expect(await screen.findByText("File over app")).toBeInTheDocument();
  expect(screen.queryByText(/Steph Ango/)).not.toBeInTheDocument();
});

test("복사하기는 프롬프트 없는 본문을 복사한다", async () => {
  mockApi(page);
  render(<UrlToMarkdown />);
  await convert();
  fireEvent.click(await screen.findByRole("button", { name: "요약해줘" }));
  fireEvent.click(screen.getByRole("button", { name: "복사하기" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(page.markdown));
});

test("ChatGPT로 열기는 프롬프트와 본문을 이 순서로 복사하고 새 탭을 연다", async () => {
  mockApi(page);
  render(<UrlToMarkdown />);
  await convert();
  fireEvent.click(await screen.findByRole("button", { name: "요약해줘" }));
  fireEvent.click(screen.getByRole("button", { name: /ChatGPT로 열기/ }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(`요약해줘\n\n${page.markdown}`));
  expect(window.open).toHaveBeenCalledWith(
    expect.stringContaining("chatgpt.com"),
    "_blank",
    expect.any(String),
  );
  expect(await screen.findByText("클립보드에 복사했습니다")).toBeInTheDocument();
});

test("프롬프트를 선택하지 않으면 본문만 복사하고, 선택한 항목을 다시 누르면 해제된다", async () => {
  mockApi(page);
  render(<UrlToMarkdown />);
  await convert();
  const chip = await screen.findByRole("button", { name: "요약해줘" });
  fireEvent.click(chip);
  fireEvent.click(chip);
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(page.markdown));
});

test("직접 입력을 고를 때만 텍스트 입력창이 보이고 그 내용이 앞에 붙는다", async () => {
  mockApi(page);
  render(<UrlToMarkdown />);
  await convert();
  expect(screen.queryByLabelText("직접 입력 프롬프트")).not.toBeInTheDocument();
  fireEvent.click(await screen.findByRole("button", { name: "직접 입력" }));
  fireEvent.change(screen.getByLabelText("직접 입력 프롬프트"), { target: { value: "핵심만" } });
  fireEvent.click(screen.getByRole("button", { name: /Claude로 열기/ }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(`핵심만\n\n${page.markdown}`));
});

test.each([
  ["fetch_failed", 502, "페이지를 가져오지 못했습니다"],
  ["no_content", 422, "본문을 추출하지 못했습니다"],
])("%s 오류는 구분된 메시지로 보인다", async (code, status, title) => {
  mockApi({ error: code }, status);
  render(<UrlToMarkdown />);
  await convert();
  expect(await screen.findByText(title)).toBeInTheDocument();
});

test("잘못된 URL 형식은 서버 호출 없이 안내한다", async () => {
  const fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  render(<UrlToMarkdown />);
  await convert("example.com");
  expect(await screen.findByText("올바른 URL이 아닙니다")).toBeInTheDocument();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("지우기는 입력, 결과, 오류를 모두 초기화한다", async () => {
  mockApi({ error: "no_content" }, 422);
  render(<UrlToMarkdown />);
  await convert();
  await screen.findByText("본문을 추출하지 못했습니다");
  fireEvent.click(screen.getByRole("button", { name: "지우기" }));
  expect(screen.getByLabelText("웹 페이지 URL")).toHaveValue("");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
