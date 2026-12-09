import { UrlToMarkdown } from "@/features/url-to-markdown/components/url-to-markdown";
import { ThemeToggle } from "@/features/url-to-markdown/components/theme-toggle";

export default function Home() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-6 sm:px-6">
      <header className="flex items-center justify-between">
        <span className="font-heading text-lg font-semibold">
          URL<span className="text-muted-foreground"> → </span>Markdown
        </span>
        <ThemeToggle />
      </header>
      <main className="flex flex-col gap-6 pb-16">
        <UrlToMarkdown />
      </main>
    </div>
  );
}
