import { expect, test } from "@playwright/test";

const page = {
  title: "File over app",
  author: "Steph Ango",
  site: "stephango.com",
  wordCount: 376,
  markdown: "## Heading\n\nBody text",
};

test.beforeEach(async ({ context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
});

test("URL을 변환하고 복사한 뒤 지우면 초기 상태로 돌아간다", async ({ page: p }) => {
  await p.route("**/api/convert", (route) => route.fulfill({ json: page }));
  await p.goto("/");

  await expect(p.getByRole("button", { name: "변환하기" })).toBeDisabled();
  await p.getByLabel("웹 페이지 URL").fill("https://stephango.com/file-over-app");
  await p.getByRole("button", { name: "변환하기" }).click();

  await expect(p.getByText("File over app")).toBeVisible();
  await expect(p.getByRole("heading", { level: 2, name: "Heading" })).toBeVisible();

  await p.getByRole("button", { name: "요약해줘" }).click();
  await p.getByRole("button", { name: "복사하기" }).click();
  // Windows 클립보드는 줄바꿈을 CRLF로 바꾼다.
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  expect(copied.split("\r\n").join("\n")).toBe(page.markdown);

  await p.getByRole("button", { name: "지우기" }).click();
  await expect(p.getByLabel("웹 페이지 URL")).toHaveValue("");
  await expect(p.getByRole("button", { name: "복사하기" })).toHaveCount(0);
});

test("가져오기 실패 오류를 보여준다", async ({ page: p }) => {
  await p.route("**/api/convert", (route) =>
    route.fulfill({ status: 502, json: { error: "fetch_failed" } }),
  );
  await p.goto("/");
  await p.getByLabel("웹 페이지 URL").fill("https://down.example/");
  await p.getByRole("button", { name: "변환하기" }).click();
  await expect(p.getByText("페이지를 가져오지 못했습니다")).toBeVisible();
});

test("다크모드 선택은 새로고침 후에도 유지된다", async ({ page: p }) => {
  await p.goto("/");
  await p.emulateMedia({ colorScheme: "light" });
  await p.getByRole("button", { name: "다크모드 전환" }).click();
  await expect(p.locator("html")).toHaveClass(/dark/);
  await p.reload();
  await expect(p.locator("html")).toHaveClass(/dark/);
});
