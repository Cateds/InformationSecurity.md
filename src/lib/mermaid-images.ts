import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { defineMdastPlugin, markdownToMdast } from "satteri";
import { renderMermaid } from "../markdown/mermaid";

/** Stable content hash so a Mermaid diagram keeps the same URL across builds. */
export function mermaidImageId(source: string): string {
  return createHash("sha1")
    .update(`m:${source}`)
    .digest("hex")
    .slice(0, 16);
}

export function mermaidImageSrc(base: string, source: string): string {
  return `${base.replace(/\/+$/, "")}/diagrams/${mermaidImageId(source)}.svg`;
}

/**
 * Make Mermaid SVGs self-contained for RSS readers: add a solid light canvas
 * behind the dark-text diagram so dark-mode readers stay legible, and ensure
 * explicit pixel dimensions are derived from `viewBox` when missing.
 */
function prepareMermaidSvg(rawSvg: string): string {
  const start = rawSvg.indexOf("<svg");
  const end = rawSvg.lastIndexOf("</svg>");
  if (start < 0 || end < 0) throw new Error("Mermaid returned no SVG");
  let svg = rawSvg.slice(start, end + "</svg>".length);

  const viewBoxMatch = /viewBox="([^"]+)"/.exec(svg)?.[1];
  if (viewBoxMatch) {
    const [minX, minY, width, height] = viewBoxMatch.trim().split(/\s+/).map(Number);
    if (
      minX !== undefined &&
      minY !== undefined &&
      width !== undefined &&
      height !== undefined &&
      [minX, minY, width, height].every(Number.isFinite)
    ) {
      svg = svg.replace(/<svg\b([^>]*)>/, (_full, attrs: string) => {
        let nextAttrs = attrs
          .replace(/\swidth="[^"]*"/, "")
          .replace(/\sheight="[^"]*"/, "")
          .replace(/\sstyle="[^"]*"/, "");
        nextAttrs += ` width="${Math.round(width)}" height="${Math.round(height)}"`;
        const background = `<rect x="${minX}" y="${minY}" width="${width}" height="${height}" rx="8" fill="#fafaf8"/>`;
        return `<svg${nextAttrs}>${background}`;
      });
      return svg;
    }
  }

  return svg.replace(
    /(<svg\b[^>]*>)/,
    '$1<rect width="100%" height="100%" rx="8" fill="#fafaf8"/>',
  );
}

function collectMarkdownFiles(directory: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) results.push(...collectMarkdownFiles(target));
    else if (entry.isFile() && /\.(?:md|mdx)$/i.test(entry.name)) results.push(target);
  }
  return results.sort();
}

function collectDiagrams(contentDir: string): Map<string, string> {
  const seen = new Map<string, string>();
  const collector = defineMdastPlugin({
    name: "course-docs-rss-mermaid-collector",
    code(node) {
      if (node.lang?.toLowerCase() !== "mermaid") return;
      seen.set(mermaidImageId(node.value), node.value);
    },
  });

  for (const file of collectMarkdownFiles(contentDir)) {
    const raw = readFileSync(file, "utf8");
    markdownToMdast(raw, {
      features: { gfm: true, math: true, directive: true, headingAttributes: true, frontmatter: true },
      mdastPlugins: [collector],
    });
  }
  return seen;
}

export interface SyncMermaidImagesOptions {
  contentDir?: string;
  outDir?: string;
}

/**
 * Render every Mermaid code block in `docs/` to `diagrams/<hash>.svg` so the
 * RSS feed can embed diagrams as ordinary `<img>` tags.
 */
export async function syncMermaidImages({
  contentDir = path.join(process.cwd(), "docs"),
  outDir = path.join(process.cwd(), "dist", "diagrams"),
}: SyncMermaidImagesOptions = {}): Promise<number> {
  mkdirSync(outDir, { recursive: true });
  const diagrams = collectDiagrams(contentDir);
  for (const [id, source] of diagrams) {
    const target = path.join(outDir, `${id}.svg`);
    if (existsSync(target)) continue;
    try {
      const svg = await renderMermaid(source);
      writeFileSync(target, prepareMermaidSvg(svg), "utf8");
    } catch (error) {
      console.warn(`[rss] Failed to render Mermaid SVG ${id}:`, error);
    }
  }
  const keep = new Set([...diagrams.keys()].map((id) => `${id}.svg`));
  for (const name of readdirSync(outDir)) {
    if (!keep.has(name)) unlinkSync(path.join(outDir, name));
  }
  return diagrams.size;
}
