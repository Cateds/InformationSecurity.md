import siteConfig from "../../site.config";

export const BUILD_DIR = "dist";
export const OUTPUT_DIR = "pdf-output";
export const OUTPUT_FILE = "InformationSecurity.pdf";

export const SITE_TITLE = "信息安全";
export const SITE_SUBTITLE = siteConfig.title;
export const SITE_KICKER = "UESTC4036 · Information Security";

const repository = siteConfig.repository;
if (!repository) {
  throw new Error("site.config.ts must define repository to export the PDF.");
}

const origin = (siteConfig.origin ?? "https://cateds.github.io").replace(/\/+$/, "");
export const SITE_URL = `${origin}/${repository.name}/`;
export const SITE_BASE = SITE_URL.replace(/\/+$/, "");
export const GITHUB_URL = `https://github.com/${repository.owner}/${repository.name}`;
export const AUTHOR_URL = "https://cateds.github.io/";
export const AUTHOR_NAME = "Cateds";
export const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

export interface PDFPart {
  label: string;
  match: (pagePath: string) => boolean;
}

export const PDF_PARTS: PDFPart[] = [
  { label: "课程讲义", match: (pagePath) => pagePath.startsWith("/content/") },
  { label: "专题辅导", match: (pagePath) => pagePath.startsWith("/tutorials/") },
  { label: "往年卷与解析", match: (pagePath) => pagePath.startsWith("/papers/") },
];

export const SKIP_PAGES = new Set<string>(["/", "/preface", "/rss"]);

export function partIndexOf(pagePath: string): number {
  return PDF_PARTS.findIndex((part) => part.match(pagePath));
}

export function partLabelOf(pagePath: string): string {
  const index = partIndexOf(pagePath);
  return index === -1 ? "其他" : PDF_PARTS[index]!.label;
}
