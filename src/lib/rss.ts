import path from "node:path";
import { defineMdastPlugin, markdownToHtml } from "satteri";
import type { SiteConfig } from "../config";
import { productionBase, withBase } from "../config";
import type { DocImageMap } from "./doc-images";
import type { DocumentGraph } from "./documents";
import { mathImageSrc } from "./math-images";
import { mermaidImageSrc } from "./mermaid-images";
import { DOCUMENT_EXTENSIONS, documentIdToPathname } from "./routes";

const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

const CALLOUT_LABELS: Record<string, string> = {
  note: "说明 / Note",
  tip: "安全实践 / Tip",
  warning: "安全假设 / Caution",
  caution: "安全假设 / Caution",
  danger: "安全警示 / Vulnerability",
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function cdata(value: string): string {
  let clean = "";
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    if (code === 0x09 || code === 0x0a || code === 0x0d || code >= 0x20) clean += char;
  }
  return `<![CDATA[${clean.replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;
}

function splitSuffix(url: string): { pathname: string; suffix: string } {
  const index = url.search(/[?#]/);
  return index < 0
    ? { pathname: url, suffix: "" }
    : { pathname: url.slice(0, index), suffix: url.slice(index) };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function absoluteAssetUrl(src: string, origin: string, base: string): string {
  if (EXTERNAL_URL.test(src)) return src.startsWith("//") ? `https:${src}` : src;
  const pathname = src.startsWith("/") ? src : `/${src}`;
  if (base !== "/" && (pathname === base.slice(0, -1) || pathname.startsWith(base))) {
    return `${origin}${pathname}`;
  }
  return `${origin}${withBase(pathname, base)}`;
}

function resolveAbsoluteUrl(
  rawUrl: string,
  isImage: boolean,
  sourceId: string,
  origin: string,
  base: string,
  images: DocImageMap,
): string {
  if (!rawUrl || EXTERNAL_URL.test(rawUrl)) return rawUrl;

  const { pathname, suffix } = splitSuffix(rawUrl);
  const sourcePathname = documentIdToPathname(sourceId);

  if (!pathname) {
    return `${origin}${withBase(sourcePathname, base)}${suffix}`;
  }

  if (pathname.startsWith("/")) {
    if (isImage) {
      const asset = images[`/docs/${pathname.replace(/^\/+/, "")}`];
      if (asset) return `${absoluteAssetUrl(asset.src, origin, base)}${suffix}`;
    }
    return `${origin}${withBase(pathname, base)}${suffix}`;
  }

  const resolved = path.posix.normalize(
    path.posix.join(path.posix.dirname(sourceId), safeDecode(pathname)),
  );
  if (resolved.startsWith("../") || resolved === "..") {
    return `${origin}${withBase(`/${resolved}`, base)}${suffix}`;
  }

  const ext = path.posix.extname(resolved).toLowerCase();
  if (!isImage && DOCUMENT_EXTENSIONS.includes(ext as (typeof DOCUMENT_EXTENSIONS)[number])) {
    const route = documentIdToPathname(resolved.slice(0, -ext.length));
    return `${origin}${withBase(route, base)}${suffix}`;
  }

  if (isImage) {
    const asset = images[`/docs/${resolved}`];
    if (asset) return `${absoluteAssetUrl(asset.src, origin, base)}${suffix}`;
  }

  return `${origin}${withBase(`/${resolved}`, base)}${suffix}`;
}

export interface RenderFeedHtmlOptions {
  sourceId: string;
  origin: string;
  base: string;
  images: DocImageMap;
}

/**
 * Render one Markdown article body for RSS `content:encoded` using `satteri`.
 *
 * Feed readers commonly strip MathJax, inline `<svg>`, and custom `<aside>`
 * styles, so formulas and Mermaid diagrams become hosted `<img>` tags,
 * callout directives become labelled `<blockquote>` elements, and links/images
 * are rewritten to absolute production URLs.
 */
export function renderFeedHtml(
  body: string,
  { sourceId, origin, base, images }: RenderFeedHtmlOptions,
): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  const assetBase = `${cleanOrigin}${base}`;

  const feedPlugin = defineMdastPlugin({
    name: "course-docs-rss-feed",
    link(node, ctx) {
      const nextUrl = resolveAbsoluteUrl(node.url, false, sourceId, cleanOrigin, base, images);
      if (nextUrl !== node.url) ctx.setField(node, "url", nextUrl);
    },
    definition(node, ctx) {
      const nextUrl = resolveAbsoluteUrl(node.url, false, sourceId, cleanOrigin, base, images);
      if (nextUrl !== node.url) ctx.setField(node, "url", nextUrl);
    },
    image(node, ctx) {
      const nextUrl = resolveAbsoluteUrl(node.url, true, sourceId, cleanOrigin, base, images);
      if (nextUrl !== node.url) ctx.setField(node, "url", nextUrl);
    },
    containerDirective(node, ctx) {
      const defaultLabel = CALLOUT_LABELS[node.name];
      if (!defaultLabel) return;

      const first = node.children[0];
      const hasCustomLabel =
        first?.type === "paragraph" && first.data?.directiveLabel === true;

      ctx.setField(node, "data", {
        hName: "blockquote",
        hProperties: { className: ["callout", `callout-${node.name}`] },
      });

      if (hasCustomLabel && first.type === "paragraph") {
        const label = ctx.textContent(first).trim() || defaultLabel;
        ctx.replaceNode(first, {
          type: "html",
          value: `<p><strong>${escapeHtml(label)}</strong></p>`,
        });
      } else {
        ctx.prependChild(node, {
          type: "html",
          value: `<p><strong>${escapeHtml(defaultLabel)}</strong></p>`,
        });
      }
    },
    math(node) {
      const src = mathImageSrc(assetBase, node.value, true);
      const alt = `TeX: ${node.value}`;
      return {
        type: "html" as const,
        value: `<figure class="math-display"><img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" /></figure>`,
      };
    },
    inlineMath(node) {
      const src = mathImageSrc(assetBase, node.value, false);
      const alt = `TeX: ${node.value}`;
      return {
        type: "html" as const,
        value: `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" />`,
      };
    },
    code(node) {
      if (node.lang?.toLowerCase() !== "mermaid") return;
      const src = mermaidImageSrc(assetBase, node.value);
      return {
        raw: `<figure class="mermaid-diagram"><img src="${escapeHtml(src)}" alt="Mermaid diagram" /></figure>`,
        mdxExpressions: false,
      };
    },
  });

  const result = markdownToHtml(body, {
    features: {
      gfm: true,
      math: true,
      directive: true,
      headingAttributes: true,
      frontmatter: true,
    },
    mdastPlugins: [feedPlugin],
  });

  return result.html;
}

/**
 * Build the full RSS 2.0 feed for every non-home document, in sidebar order.
 * Every item shares the latest content date because some readers (e.g. Readest)
 * sort by pubDate ascending, which would otherwise scramble the course order.
 */
export function createRssXml(
  graph: DocumentGraph,
  config: SiteConfig,
  images: DocImageMap = {},
): string {
  const origin = (config.origin ?? "https://cateds.github.io").replace(/\/+$/, "");
  const base = productionBase(config);
  const absolute = (pathname: string) => `${origin}${withBase(pathname, base)}`;
  const items = graph.orderedPages.filter((page) => page.route !== "");

  const contents = items.map((page) =>
    renderFeedHtml(page.entry.body?.trim() ?? "", {
      sourceId: page.id,
      origin,
      base,
      images,
    }),
  );

  const latest = items
    .map((item) => (item.lastUpdated ? item.lastUpdated.getTime() : Number.NaN))
    .filter((time) => !Number.isNaN(time))
    .sort((a, b) => a - b)
    .at(-1);
  const feedDate = new Date(latest ?? Date.now()).toUTCString();

  const feedUrl = absolute("/rss.xml");
  const entries = items.flatMap((item, index) => {
    const link = absolute(item.pathname);
    const description = item.entry.data.description ?? `阅读《${item.title}》`;
    return [
      "    <item>",
      `      <title>${escapeXml(item.title)}</title>`,
      `      <link>${escapeXml(link)}</link>`,
      `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
      `      <description>${escapeXml(description)}</description>`,
      `      <content:encoded>${cdata(contents[index] ?? "")}</content:encoded>`,
      `      <pubDate>${feedDate}</pubDate>`,
      "    </item>",
    ];
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">',
    "  <channel>",
    `    <title>${escapeXml(config.title)}</title>`,
    `    <link>${escapeXml(absolute("/"))}</link>`,
    `    <description>${escapeXml(config.description)}</description>`,
    `    <language>${escapeXml(config.lang)}</language>`,
    `    <lastBuildDate>${feedDate}</lastBuildDate>`,
    `    <generator>${escapeXml(config.repository?.name ?? config.title)}</generator>`,
    `    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />`,
    ...entries,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");
}
