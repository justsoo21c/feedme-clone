"use client";

import { AlertCircleIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

import type { ConvertedPage, ConvertErrorCode } from "../types";
import { LlmHandoff } from "./llm-handoff";
import { ResultCard } from "./result-card";

const ERROR_MESSAGES: Record<ConvertErrorCode, { title: string; body: string }> = {
  invalid_url: {
    title: "올바른 URL이 아닙니다",
    body: "http:// 또는 https://로 시작하는 공개 웹 주소를 입력해 주세요.",
  },
  fetch_failed: {
    title: "페이지를 가져오지 못했습니다",
    body: "서버가 응답하지 않거나(시간 초과) 접근을 거부했습니다. 주소를 확인하고 다시 시도해 주세요.",
  },
  no_content: {
    title: "본문을 추출하지 못했습니다",
    body: "페이지는 열렸지만 읽을 수 있는 본문이 없습니다. 로그인이 필요하거나 스크립트로만 내용이 그려지는 페이지일 수 있습니다.",
  },
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; code: ConvertErrorCode }
  | { status: "success"; page: ConvertedPage; pageUrl: string };

export function UrlToMarkdown() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<State>({ status: "idle" });
  const requestId = useRef(0);

  async function convert() {
    const target = url.trim();
    if (!target) return;
    if (!/^https?:\/\/\S+$/i.test(target)) {
      setState({ status: "error", code: "invalid_url" });
      return;
    }

    const id = ++requestId.current;
    setState({ status: "loading" });
    let next: State;
    try {
      const response = await fetch("/api/convert", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: target }),
      });
      const data = await response.json();
      next = response.ok
        ? { status: "success", page: data, pageUrl: target }
        : { status: "error", code: data.error in ERROR_MESSAGES ? data.error : "fetch_failed" };
    } catch {
      next = { status: "error", code: "fetch_failed" };
    }
    if (id === requestId.current) setState(next);
  }

  function clear() {
    requestId.current++;
    setUrl("");
    setState({ status: "idle" });
  }

  const loading = state.status === "loading";

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            웹 페이지를 Markdown으로 바꿔 LLM에 바로 넘기세요
          </h1>
          <p className="text-muted-foreground">
            URL을 붙여넣으면 본문만 추출합니다. 복사하거나 파일로 받고, ChatGPT·Claude에 이어서 물어볼 수 있습니다.
          </p>
        </div>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            convert();
          }}
        >
          <div className="relative flex-1">
            <Input
              type="text"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              className="h-10 pr-10"
              placeholder="https://example.com/article"
              aria-label="웹 페이지 URL"
              aria-invalid={state.status === "error" && state.code === "invalid_url"}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            {(url || state.status !== "idle") && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1 right-1"
                aria-label="지우기"
                onClick={clear}
              >
                <XIcon />
              </Button>
            )}
          </div>
          <Button type="submit" size="lg" disabled={!url.trim() || loading}>
            변환하기
          </Button>
        </form>
      </section>

      {state.status === "idle" && (
        <p className="text-sm text-muted-foreground">
          예: <code className="rounded bg-muted px-1 py-0.5 font-mono">https://stephango.com/file-over-app</code>. 로그인이
          필요한 페이지나 스크립트로만 그려지는 페이지는 본문을 가져오지 못할 수 있습니다.
        </p>
      )}

      {loading && (
        <div className="flex flex-col gap-3" aria-live="polite">
          <p className="text-sm text-muted-foreground">본문을 가져와 Markdown으로 바꾸는 중입니다…</p>
          <Skeleton className="h-7 w-3/5" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      )}

      {state.status === "error" && (
        <Alert variant="destructive" role="alert">
          <AlertCircleIcon />
          <AlertTitle>{ERROR_MESSAGES[state.code].title}</AlertTitle>
          <AlertDescription>
            {ERROR_MESSAGES[state.code].body}
            {state.code !== "invalid_url" && (
              <div className="mt-2">
                <Button variant="outline" size="sm" onClick={convert}>
                  다시 시도
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {state.status === "success" && (
        <>
          <ResultCard page={state.page} pageUrl={state.pageUrl} />
          <LlmHandoff markdown={state.page.markdown} />
        </>
      )}
    </div>
  );
}
