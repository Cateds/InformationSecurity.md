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
import MathJax from "mathjax";
import { defineMdastPlugin, markdownToMdast } from "satteri";

type MathJaxInstance = Awaited<ReturnType<typeof MathJax.init>>;
type Formula = { tex: string; display: boolean };

let instance: Promise<MathJaxInstance> | undefined;

function getMathJax() {
  return (instance ??= MathJax.init({
    loader: { load: ["input/tex", "output/svg"] },
    output: {
      displayOverflow: "overflow",
      linebreaks: { inline: false },
    },
    svg: { fontCache: "local" },
  }));
}

/** Stable content hash so a formula keeps the same URL across builds. */
export function mathImageId(tex: string, display: boolean): string {
  return createHash("sha1")
    .update(display ? `d:${tex}` : `i:${tex}`)
    .digest("hex")
    .slice(0, 16);
}

export function mathImageSrc(base: string, tex: string, display: boolean): string {
  return `${base.replace(/\/+$/, "")}/math/${mathImageId(tex, display)}.svg`;
}

/** Keep formulas legible in both light and dark feed readers. */
const COLOR_STYLE =
  "<style>svg{color:#374151}@media(prefers-color-scheme:dark){svg{color:#d1d5db}}</style>";
const BASE_FONT_PX = 18;

/**
 * Turn MathJax's `<mjx-container><svg>` output into a standalone SVG file.
 * Feed readers never load MathJax's container CSS, so convert `ex` dimensions
 * into concrete pixel sizes and inject a color-scheme-aware stylesheet.
 */
function prepareSvg(xml: string): string {
  const start = xml.indexOf("<svg");
  const end = xml.lastIndexOf("</svg>");
  if (start < 0 || end < 0) throw new Error("MathJax returned no SVG");
  let svg = xml.slice(start, end + "</svg>".length);

  const viewBox = /viewBox="([^"]+)"/.exec(svg)?.[1];
  if (viewBox) {
    const [, , width, height] = viewBox.trim().split(/\s+/).map(Number);
    if (width !== undefined && height !== undefined && Number.isFinite(width) && Number.isFinite(height)) {
      const px = (value: number) => `${Math.round((value / 1000) * BASE_FONT_PX * 100) / 100}`;
      svg = svg
        .replace(/\swidth="[^"]*"/, ` width="${px(width)}"`)
        .replace(/\sheight="[^"]*"/, ` height="${px(height)}"`);
    }
  }

  // Strip inline styles (e.g. vertical-align) that feed readers discard anyway.
  svg = svg.replace(/(<svg\b[^>]*?)\sstyle="[^"]*"/, "$1");
  return svg.replace(/(<svg\b[^>]*>)/, `$1${COLOR_STYLE}`);
}

async function renderMathSvg(tex: string, display: boolean): Promise<string> {
  const mathJax = await getMathJax();
  const node = await mathJax.tex2svgPromise(tex, { display });
  return prepareSvg(mathJax.startup.adaptor.serializeXML(node));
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

function collectFormulas(contentDir: string): Map<string, Formula> {
  const seen = new Map<string, Formula>();
  const collector = defineMdastPlugin({
    name: "course-docs-rss-math-collector",
    math(node) {
      seen.set(mathImageId(node.value, true), { tex: node.value, display: true });
    },
    inlineMath(node) {
      seen.set(mathImageId(node.value, false), { tex: node.value, display: false });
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

export interface SyncMathImagesOptions {
  contentDir?: string;
  outDir?: string;
}

/**
 * Render every formula in `docs/` to `math/<hash>.svg` so the RSS feed can
 * reference them via standard `<img>` tags. Existing files are reused; stale
 * files are pruned.
 */
export async function syncMathImages({
  contentDir = path.join(process.cwd(), "docs"),
  outDir = path.join(process.cwd(), "dist", "math"),
}: SyncMathImagesOptions = {}): Promise<number> {
  mkdirSync(outDir, { recursive: true });
  const formulas = collectFormulas(contentDir);
  for (const [id, formula] of formulas) {
    const target = path.join(outDir, `${id}.svg`);
    if (existsSync(target)) continue;
    try {
      writeFileSync(target, await renderMathSvg(formula.tex, formula.display), "utf8");
    } catch (error) {
      console.warn(`[rss] Failed to render math SVG ${id}:`, error);
    }
  }
  const keep = new Set([...formulas.keys()].map((id) => `${id}.svg`));
  for (const name of readdirSync(outDir)) {
    if (!keep.has(name)) unlinkSync(path.join(outDir, name));
  }
  return formulas.size;
}
