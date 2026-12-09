export type ConvertedPage = {
  title: string;
  author: string;
  site: string;
  wordCount: number;
  markdown: string;
};

export type ConvertErrorCode = "invalid_url" | "fetch_failed" | "no_content";
