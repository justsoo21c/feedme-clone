"use client";

import { CheckIcon, CopyIcon, DownloadIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { markdownFileName } from "../prompt";
import type { ConvertedPage } from "../types";
import { MarkdownView } from "./markdown-view";

export function ResultCard({ page, pageUrl }: { page: ConvertedPage; pageUrl: string }) {
  const [copied, setCopied] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(page.markdown);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied("idle"), 2000);
  }

  function download() {
    const blob = new Blob([page.markdown], { type: "text/markdown;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = markdownFileName(page.title, pageUrl);
    link.click();
    URL.revokeObjectURL(href);
  }

  const meta = [page.author, page.site !== page.author ? page.site : "", page.wordCount ? `${page.wordCount}단어` : ""].filter(Boolean);

  return (
    <Card>
      <CardHeader className="gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <CardTitle className="text-xl">{page.title || new URL(pageUrl).hostname}</CardTitle>
          {meta.length > 0 && <CardDescription>{meta.join(" · ")}</CardDescription>}
        </div>
        <div className="flex shrink-0 flex-wrap gap-2" title="프롬프트 없이 본문만 담깁니다">
          <Button onClick={copy}>
            {copied === "done" ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
            {copied === "done" ? "복사했습니다" : copied === "failed" ? "복사 실패" : "복사하기"}
          </Button>
          <Button variant="outline" onClick={download}>
            <DownloadIcon data-icon="inline-start" />
            .md 다운로드
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <MarkdownView markdown={page.markdown} />
      </CardContent>
    </Card>
  );
}
