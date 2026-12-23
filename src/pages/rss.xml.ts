import path from "node:path";
import { getCollection } from "astro:content";
import siteConfig from "../../site.config";
import { createDocImageMap } from "../lib/doc-images";
import { createDocumentGraph } from "../lib/documents";
import { syncMathImages } from "../lib/math-images";
import { syncMermaidImages } from "../lib/mermaid-images";
import { createRssXml } from "../lib/rss";

export const prerender = true;

export async function GET() {
  if (import.meta.env.DEV) {
    const contentDir = path.resolve(process.cwd(), "docs");
    await Promise.all([
      syncMathImages({ contentDir, outDir: path.resolve(process.cwd(), "public", "math") }),
      syncMermaidImages({ contentDir, outDir: path.resolve(process.cwd(), "public", "diagrams") }),
    ]);
  }

  const entries = await getCollection("docs");
  const graph = createDocumentGraph(entries, siteConfig);
  const xml = createRssXml(graph, siteConfig, await createDocImageMap());

  return new Response(xml, {
    headers: {
      // `application/xml` lets browsers like Firefox/Zen render the feed inline
      // instead of downloading it; the <link rel="alternate"> type stays RSS.
      "content-type": "application/xml; charset=utf-8",
      "content-disposition": 'inline; filename="rss.xml"',
    },
  });
}
