import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import GithubSlugger from "github-slugger";
import type { Definition, Image, Link } from "mdast";
import { defineMdastPlugin, type MdastVisitorContext } from "satteri";
import { withBase } from "../config";
import {
  DOCUMENT_EXTENSIONS,
  documentIdToPathname,
  filePathToDocumentId,
} from "../lib/routes";

interface RelativeLinksOptions {
  docsRoot: string;
  base: string;
}

const headingCache = new Map<string, Set<string>>();

export function relativeLinksPlugin(options: RelativeLinksOptions) {
  const docsRoot = path.resolve(options.docsRoot);

  return defineMdastPlugin({
    name: "course-docs-relative-links",
    options: { position: true },
    link(node, ctx) {
      rewriteLink(node, ctx, docsRoot, options.base);
    },
    definition(node, ctx) {
      rewriteLink(node, ctx, docsRoot, options.base);
    },
    image(node, ctx) {
      validateAsset(node.url, node, ctx, docsRoot);
    },
  });
}

type LinkNode = Readonly<Link | Definition>;
type LinkContext = MdastVisitorContext;

function rewriteLink(
  node: LinkNode,
  ctx: LinkContext,
  docsRoot: string,
  base: string,
): void {
  const sourceFile = sourceFilePath(ctx.fileURL, docsRoot);
  if (!sourceFile || !isRelativeUrl(node.url)) return;

  const { pathname, suffix, fragment } = splitUrl(node.url);
  if (!pathname) {
    if (fragment) validateFragment(sourceFile, fragment, node, ctx, docsRoot);
    return;
  }

  const decodedPath = safeDecode(pathname);
  const unresolvedTarget = path.resolve(path.dirname(sourceFile), decodedPath);
  const target = resolveDocument(unresolvedTarget);
  const expectsDocument = DOCUMENT_EXTENSIONS.includes(
    path.extname(decodedPath).toLowerCase() as (typeof DOCUMENT_EXTENSIONS)[number],
  );

  if (!target) {
    if (expectsDocument) warn(`Document link target does not exist: ${node.url}`, node, ctx, docsRoot);
    return;
  }

  if (!isInside(target, docsRoot)) {
    warn(`Document link leaves the docs directory: ${node.url}`, node, ctx, docsRoot);
    return;
  }

  if (fragment) validateFragment(target, fragment, node, ctx, docsRoot);

  const id = filePathToDocumentId(target, docsRoot);
  const route = documentIdToPathname(id);
  const rewrittenUrl = `${withBase(route, base)}${suffix}`;
  if (node.type === "link") ctx.setProperty(node, "url", rewrittenUrl);
  else ctx.setProperty(node, "url", rewrittenUrl);
}

function validateAsset(
  rawUrl: string,
  node: Readonly<Image>,
  ctx: MdastVisitorContext,
  docsRoot: string,
): void {
  if (!isRelativeUrl(rawUrl)) return;
  const sourceFile = sourceFilePath(ctx.fileURL, docsRoot);
  if (!sourceFile) return;
  const { pathname } = splitUrl(rawUrl);
  if (!pathname) return;

  const target = path.resolve(path.dirname(sourceFile), safeDecode(pathname));
  if (!isFile(target)) warn(`Image target does not exist: ${rawUrl}`, node, ctx, docsRoot);
}

function validateFragment(
  targetFile: string,
  rawFragment: string,
  node: LinkNode,
  ctx: LinkContext,
  docsRoot: string,
): void {
  const fragment = safeDecode(rawFragment.replace(/^#/, ""));
  if (!fragment || collectHeadingIds(targetFile).has(fragment)) return;
  warn(`Heading fragment does not exist in ${path.relative(docsRoot, targetFile)}: #${fragment}`, node, ctx, docsRoot);
}

function collectHeadingIds(filePath: string): Set<string> {
  const cached = headingCache.get(filePath);
  if (cached) return cached;

  const source = fs.readFileSync(filePath, "utf8");
  const ids = new Set<string>();
  const slugger = new GithubSlugger();
  let inFence = false;
  let inFrontmatter = source.startsWith("---\n");

  for (const line of source.split(/\r?\n/)) {
    if (inFrontmatter) {
      if (line === "---") inFrontmatter = false;
      continue;
    }
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (!match?.[2]) continue;
    const explicit = /\s+\{#([^\s}]+)(?:\s+[^}]*)?\}\s*$/.exec(match[2]);
    if (explicit?.[1]) {
      ids.add(explicit[1]);
      continue;
    }
    ids.add(slugger.slug(plainHeadingText(match[2])));
  }

  headingCache.set(filePath, ids);
  return ids;
}

function plainHeadingText(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/<[^>]+>/g, "")
    .trim();
}

function resolveDocument(target: string): string | undefined {
  const extension = path.extname(target).toLowerCase();
  if (DOCUMENT_EXTENSIONS.includes(extension as (typeof DOCUMENT_EXTENSIONS)[number])) {
    return isFile(target) ? target : undefined;
  }
  if (extension) return;

  for (const candidate of [
    ...DOCUMENT_EXTENSIONS.map((item) => `${target}${item}`),
    ...DOCUMENT_EXTENSIONS.map((item) => path.join(target, `index${item}`)),
  ]) {
    if (isFile(candidate)) return candidate;
  }
  return undefined;
}

function splitUrl(url: string): {
  pathname: string;
  suffix: string;
  fragment: string;
} {
  const hashIndex = url.indexOf("#");
  const beforeHash = hashIndex === -1 ? url : url.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : url.slice(hashIndex);
  const queryIndex = beforeHash.indexOf("?");
  const pathname = queryIndex === -1 ? beforeHash : beforeHash.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : beforeHash.slice(queryIndex);
  return { pathname, suffix: `${query}${hash}`, fragment: hash };
}

function isRelativeUrl(url: string): boolean {
  if (!url || url.startsWith("/") || url.startsWith("//")) return false;
  return !/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(url);
}

function sourceFilePath(fileUrl: URL | undefined, docsRoot: string): string | undefined {
  if (!fileUrl) return;
  const filePath = fileURLToPath(fileUrl);
  return isInside(filePath, docsRoot) ? filePath : undefined;
}

function warn(
  message: string,
  node: LinkNode | Readonly<Image>,
  ctx: MdastVisitorContext,
  docsRoot: string,
): void {
  const source = sourceFilePath(ctx.fileURL, docsRoot);
  const line = node.position?.start.line;
  const location = source
    ? `${path.relative(docsRoot, source)}${line ? `:${line}` : ""}`
    : "unknown source";
  const fullMessage = `[docs] ${location} ${message}`;
  ctx.report({ message: fullMessage, node, severity: "warning" });
  console.warn(fullMessage);
}

function isInside(filePath: string, directory: string): boolean {
  const relative = path.relative(directory, filePath);
  return relative !== ".." && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

function isFile(filePath: string): boolean {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
