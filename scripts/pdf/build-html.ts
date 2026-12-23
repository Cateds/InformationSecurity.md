import { readFileSync } from "node:fs";
import type { PDFPart } from "./config";

export interface BuildHtmlOptions {
  siteTitle: string;
  siteSubtitle: string;
  kicker: string;
  tag: string;
  siteUrl: string;
  githubUrl: string;
  authorUrl: string;
  authorName: string;
  licenseUrl: string;
  parts: PDFPart[];
  cssHrefs: string[];
}

export interface ArticleData {
  path: string;
  title: string;
  content: string;
  part: string;
}

const PDF_STYLES = readFileSync(new URL("./styles.css", import.meta.url), "utf8");

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function buildHtml(articles: ArticleData[], opts: BuildHtmlOptions): string {
  let tocHtml = "";
  let groupIndex = 0;

  for (const part of opts.parts) {
    const partArticles = articles
      .map((article, index) => ({ article, index }))
      .filter(({ article }) => article.part === part.label);

    if (partArticles.length === 0) continue;
    groupIndex += 1;

    tocHtml += `<section class="toc-group">
    <h3><span class="toc-index">${String(groupIndex).padStart(2, "0")}</span><span>${escapeHtml(part.label)}</span></h3>
    <ul>`;
    for (const { article, index } of partArticles) {
      tocHtml += `<li><a href="#page-${index}" data-target="page-${index}"><span class="toc-title">${escapeHtml(article.title || "(无标题)")}</span><span class="toc-dots"></span><span class="toc-page"></span></a></li>`;
    }
    tocHtml += `</ul>
  </section>`;
  }

  let articlesHtml = "";
  for (let i = 0; i < articles.length; i++) {
    const article = articles[i]!;
    const previous = articles[i - 1];
    const partLabel = previous?.part === article.part ? undefined : article.part;
    articlesHtml += `
  <article class="article" id="page-${i}">
    ${partLabel ? `<p class="part-label"><span aria-hidden="true"></span>${escapeHtml(partLabel)}</p>` : ""}
    <h1 class="a-title">${escapeHtml(article.title || "")}</h1>
    <div class="document-content a-content">
      ${article.content}
    </div>
  </article>\n`;
  }

  const date = new Date().toISOString().slice(0, 10);
  const tagline = `UESTC4036 课程讲义、专题辅导与往年期末真题解析${opts.tag ? ` · ${opts.tag}` : ""}`;

  return `<!DOCTYPE html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="UTF-8">
<meta name="color-scheme" content="light">
<title>${escapeHtml(opts.siteSubtitle)}</title>
${opts.cssHrefs.map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`).join("\n")}
<style>
${PDF_STYLES}
</style>
</head>
<body>
  <section class="cover">
    <div class="cover-main">
      <div class="cover-pill">
        <span class="cover-pill-dot" aria-hidden="true"></span>
        <span>${escapeHtml(opts.kicker)}</span>
      </div>

      <h1 class="cover-title">${escapeHtml(opts.siteSubtitle)}</h1>
      <p class="cover-zh">${escapeHtml(opts.siteTitle)}</p>
      <div class="cover-accent" aria-hidden="true"></div>
      <p class="cover-tagline">${escapeHtml(tagline)}</p>

      <div class="cover-links">
        <a class="cover-btn-primary" href="${opts.siteUrl}">在线阅读</a>
        <a class="cover-btn-tonal" href="${opts.githubUrl}">GitHub</a>
        <a class="cover-btn-tonal" href="${opts.authorUrl}">${escapeHtml(opts.authorName)}</a>
      </div>
    </div>

    <footer class="cover-footer">
      <div class="cover-meta-row">
        <span>by <strong>${escapeHtml(opts.authorName)}</strong></span>
        <span>·</span>
        <span>${date}</span>
        <span>·</span>
        <span>Glasgow College, UESTC</span>
      </div>
      <div class="cover-meta-license">
        <a href="${opts.licenseUrl}">CC BY-SA 4.0</a> · 允许分享与改编，需署名并以相同方式共享
      </div>
    </footer>
  </section>

  <section class="toc">
    <div class="toc-pill">
      <span class="cover-pill-dot" aria-hidden="true"></span>
      <span>Contents</span>
    </div>
    <h2>目录</h2>
    ${tocHtml}
  </section>

  ${articlesHtml}
</body>
</html>`;
}
