import path from "node:path";
import type { Image, Link } from "mdast";
import { defineMdastPlugin, markdownToMdast } from "satteri";
import type { SiteConfig } from "../config";
import { productionBase, withBase } from "../config";
import type { DocImageMap } from "./doc-images";
import type { DocumentGraph } from "./documents";
import { DOCUMENT_EXTENSIONS, documentIdToPathname } from "./routes";

const EXTERNAL_URL = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i;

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

export function resolveAbsoluteUrl(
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

export interface RewriteLinksOptions {
  sourceId: string;
  origin: string;
  base: string;
  images: DocImageMap;
}

/**
 * Rewrite content-relative links and images in raw Markdown to absolute
 * production URLs so `llms-full.txt` stays self-contained at the site root.
 */
export function rewriteLlmsBodyLinks(body: string, options: RewriteLinksOptions): string {
  const edits: { start: number; end: number; url: string }[] = [];

  const collect = (node: Readonly<Link | Image>, isImage: boolean) => {
    if (!node.url || EXTERNAL_URL.test(node.url)) return;
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) return;

    const range = destinationRange(body.slice(start, end));
    if (!range) return;

    const url = resolveAbsoluteUrl(
      node.url,
      isImage,
      options.sourceId,
      options.origin,
      options.base,
      options.images,
    );
    edits.push({ start: start + range.start, end: start + range.end, url });
  };

  const collector = defineMdastPlugin({
    name: "course-docs-llms-link-collector",
    options: { position: true },
    link(node) {
      collect(node, false);
    },
    image(node) {
      collect(node, true);
    },
  });

  markdownToMdast(body, {
    features: { gfm: true, math: true, directive: true, headingAttributes: true, frontmatter: true },
    mdastPlugins: [collector],
  });

  let output = body;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    output = output.slice(0, edit.start) + edit.url + output.slice(edit.end);
  }
  return output;
}

function destinationRange(text: string): { start: number; end: number } | undefined {
  const open = text.lastIndexOf("](");
  if (open < 0) return undefined;
  let start = open + 2;
  while (start < text.length && /\s/.test(text[start] ?? "")) start += 1;
  if (text[start] === "<") {
    const end = text.indexOf(">", start + 1);
    return end < 0 ? undefined : { start: start + 1, end };
  }
  let depth = 0;
  for (let index = start; index < text.length; index += 1) {
    const character = text[index];
    if (character === "\\") {
      index += 1;
    } else if (/\s/.test(character ?? "") && depth === 0) {
      return { start, end: index };
    } else if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      if (depth === 0) return { start, end: index };
      depth -= 1;
    }
  }
  return undefined;
}

function resolveOrigin(config: SiteConfig): string {
  return (config.origin ?? "https://cateds.github.io").replace(/\/+$/, "");
}

export function createLlmsIndex(graph: DocumentGraph, config: SiteConfig): string {
  const origin = resolveOrigin(config);
  const base = productionBase(config);
  const absolute = (pathname: string) => `${origin}${withBase(pathname, base)}`;
  const lines = [
    `# ${config.title}`,
    "",
    `> ${config.description}`,
    "",
    "## Course documents",
    "",
    ...graph.orderedPages.map((page) => {
      const description = page.entry.data.description
        ? `: ${page.entry.data.description}`
        : "";
      return `- [${page.title}](${absolute(page.pathname)})${description}`;
    }),
    "",
    `- [Full course content](${absolute("/llms-full.txt")})`,
  ];

  return `${lines.join("\n")}\n`;
}

export function createLlmsFull(
  graph: DocumentGraph,
  config: SiteConfig,
  images: DocImageMap = {},
): string {
  const origin = resolveOrigin(config);
  const base = productionBase(config);
  const absolute = (pathname: string) => `${origin}${withBase(pathname, base)}`;

  const sections = graph.orderedPages.map((page) => {
    const source = page.entry.body?.trim() ?? "";
    const rewritten = rewriteLlmsBodyLinks(source, {
      sourceId: page.id,
      origin,
      base,
      images,
    });
    return [`# ${page.title}`, `Source: ${absolute(page.pathname)}`, "", rewritten].join("\n");
  });

  return `${[`# ${config.title}`, "", config.description, "", ...sections].join("\n\n")}\n`;
}
