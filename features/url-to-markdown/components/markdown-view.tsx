import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** 원본 HTML은 렌더링하지 않고(react-markdown 기본값) Markdown만 그린다. */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div
      className="markdown-body max-h-[32rem] overflow-y-auto rounded-md border bg-background p-4 text-sm leading-relaxed focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      tabIndex={0}
      aria-label="변환된 Markdown 본문"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          ),
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
