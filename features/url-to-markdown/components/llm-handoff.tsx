"use client";

import { ArrowUpRightIcon, CheckIcon } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

import { composeClipboardText, CUSTOM_PROMPT, LLM_TARGETS, PROMPT_PRESETS } from "../prompt";

type Notice = { kind: "success" | "error"; title: string; body: string };

export function LlmHandoff({ markdown }: { markdown: string }) {
  const [selected, setSelected] = useState<string>("");
  const [customText, setCustomText] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const isCustom = selected === CUSTOM_PROMPT;
  const prompt = isCustom ? customText : selected;

  async function openIn(target: (typeof LLM_TARGETS)[number]) {
    try {
      await navigator.clipboard.writeText(composeClipboardText(prompt, markdown));
    } catch {
      setNotice({
        kind: "error",
        title: "클립보드에 복사하지 못했습니다",
        body: "브라우저가 클립보드 접근을 막았습니다. 복사하기 버튼으로 직접 복사해 주세요.",
      });
      return;
    }
    window.open(target.url, "_blank", "noopener,noreferrer");
    setNotice({
      kind: "success",
      title: "클립보드에 복사했습니다",
      body: `${target.name} 입력창에 붙여넣으세요.`,
    });
  }

  return (
    <section className="flex flex-col gap-3" aria-labelledby="llm-heading">
      <h2 id="llm-heading" className="text-sm font-medium">
        LLM에 넘기기
      </h2>
      <ToggleGroup
        variant="outline"
        spacing={2}
        className="flex-wrap"
        aria-label="프롬프트"
        value={selected ? [selected] : []}
        onValueChange={(values) => setSelected(values[0] ?? "")}
      >
        {[...PROMPT_PRESETS, CUSTOM_PROMPT].map((label) => (
          <ToggleGroupItem key={label} value={label}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs text-muted-foreground">
        프롬프트를 고르지 않으면 본문만 전달합니다. 선택한 항목을 한 번 더 누르면 해제됩니다.
      </p>
      {isCustom && (
        <div className="flex flex-col gap-1.5">
          <Textarea
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="예: 핵심 주장 3가지만 불릿으로 정리해줘"
            aria-label="직접 입력 프롬프트"
          />
          <p className="text-xs text-muted-foreground">
            이번에만 사용합니다. 저장하지 않으며 새로고침하면 사라집니다.
          </p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {LLM_TARGETS.map((target) => (
          <Button key={target.name} variant="outline" onClick={() => openIn(target)}>
            {target.name}로 열기
            <ArrowUpRightIcon data-icon="inline-end" />
          </Button>
        ))}
      </div>
      {notice && (
        <Alert variant={notice.kind === "error" ? "destructive" : "default"} role="status">
          {notice.kind === "success" && <CheckIcon />}
          <AlertTitle>{notice.title}</AlertTitle>
          <AlertDescription>{notice.body}</AlertDescription>
        </Alert>
      )}
    </section>
  );
}
