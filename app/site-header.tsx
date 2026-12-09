import Link from "next/link";
import { Suspense } from "react";

import { AuthNav } from "@/features/auth";
import { ThemeToggle } from "@/features/url-to-markdown/components/theme-toggle";

export function SiteHeader() {
  return (
    <header className="flex items-center justify-between">
      <Link href="/" className="font-heading text-lg font-semibold">
        URL<span className="text-muted-foreground"> → </span>Markdown
      </Link>
      <nav className="flex items-center gap-2">
        <Suspense>
          <AuthNav />
        </Suspense>
        <ThemeToggle />
      </nav>
    </header>
  );
}
