import { describe, expect, test } from "bun:test";
import type { SiteConfig } from "../config";
import type { DocumentGraph, DocumentPage } from "./documents";
import { mathImageId } from "./math-images";
import { mermaidImageId } from "./mermaid-images";
import { createRssXml, renderFeedHtml } from "./rss";

const origin = "https://example.com";
const base = "/InformationSecurity.md/";
const assetBase = `${origin}${base.slice(0, -1)}`;
const images = {
  "/docs/content/assets/diagram.png": { src: "/_astro/diagram.abc123.webp" },
};

function render(body: string) {
  return renderFeedHtml(body, { sourceId: "content/chap1", origin, base, images });
}

describe("RSS content rendering", () => {
  test("turns inline and display math into hosted SVG images", () => {
    const html = render("行内 $x^2$ 结束。\n\n$$\nE = mc^2\n$$\n");
    expect(html).toContain(
      `<img src="${assetBase}/math/${mathImageId("x^2", false)}.svg" alt="TeX: x^2" />`,
    );
    expect(html).toContain(
      `<figure class="math-display"><img src="${assetBase}/math/${mathImageId("E = mc^2", true)}.svg"`,
    );
    expect(html).not.toContain("$x^2$");
    expect(html).not.toContain("<mjx-container");
  });

  test("turns mermaid blocks into hosted SVG images", () => {
    const source = "flowchart LR\n  A --> B";
    const html = render(`\`\`\`mermaid\n${source}\n\`\`\`\n`);
    expect(html).toContain(
      `<figure class="mermaid-diagram"><img src="${assetBase}/diagrams/${mermaidImageId(source)}.svg" alt="Mermaid diagram" /></figure>`,
    );
    expect(html).not.toContain("<pre");
  });

  test("renders callout directives with default and custom labels as blockquotes", () => {
    const html = render(
      ":::tip\n默认提示内容\n:::\n\n:::note[工程纠偏]\n自定义标题内容\n:::\n",
    );
    expect(html).toContain("<blockquote");
    expect(html).toContain("<strong>安全实践 / Tip</strong>");
    expect(html).toContain("默认提示内容");
    expect(html).toContain("<strong>工程纠偏</strong>");
    expect(html).toContain("自定义标题内容");
  });

  test("rewrites relative document links and images to absolute production URLs", () => {
    const html = render("[Ch.2](./chap2.md#经典密码)\n\n![diagram](assets/diagram.png)\n");
    expect(html).toContain(`href="${assetBase}/content/chap2/#%E7%BB%8F%E5%85%B8%E5%AF%86%E7%A0%81"`);
    expect(html).toContain(`src="${assetBase}/_astro/diagram.abc123.webp"`);
  });

  test("keeps details blocks intact", () => {
    const html = render("<details>\n<summary>参考解答</summary>\n\n**答案**\n\n</details>\n");
    expect(html).toContain("<details>");
    expect(html).toContain("<summary>参考解答</summary>");
    expect(html).toContain("<strong>答案</strong>");
  });

  test("creates RSS 2.0 XML excluding home and sanitizing CDATA", () => {
    const homePage = {
      id: "index",
      route: "",
      pathname: "/",
      title: "Home",
      wordCount: 10,
      readingMinutes: 1,
      entry: { body: "home", data: { description: "home desc" } },
    } as unknown as DocumentPage;

    const chap1 = {
      id: "content/chap1",
      route: "content/chap1",
      pathname: "/content/chap1/",
      title: "Ch1 & Intro",
      wordCount: 100,
      readingMinutes: 1,
      lastUpdated: new Date("2026-10-01T00:00:00Z"),
      entry: { body: "<!-- ]]> --> marker", data: { description: "desc <1>" } },
    } as unknown as DocumentPage;

    const chap2 = {
      id: "content/chap2",
      route: "content/chap2",
      pathname: "/content/chap2/",
      title: "Ch2",
      wordCount: 100,
      readingMinutes: 1,
      lastUpdated: new Date("2026-10-15T00:00:00Z"),
      entry: { body: "body 2", data: {} },
    } as unknown as DocumentPage;

    const graph = {
      pages: [homePage, chap1, chap2],
      pagesById: new Map(),
      sidebar: [],
      orderedPages: [homePage, chap1, chap2],
    } as DocumentGraph;

    const config: SiteConfig = {
      title: "InfoSec",
      description: "Notes",
      lang: "zh-CN",
      origin,
      repository: { owner: "Cateds", name: "InformationSecurity.md" },
      sidebar: [],
    };

    const xml = createRssXml(graph, config, images);
    expect(xml).toContain(`<atom:link href="${assetBase}/rss.xml" rel="self" type="application/rss+xml" />`);
    expect(xml).not.toContain("<title>Home</title>");
    expect(xml).toContain("<title>Ch1 &amp; Intro</title>");
    expect(xml).toContain("<description>desc &lt;1&gt;</description>");
    expect(xml).toContain("]]]]><![CDATA[>");
    // Both items share the latest updated date to preserve course reading order.
    const expectedDate = new Date("2026-10-15T00:00:00Z").toUTCString();
    expect(xml.match(new RegExp(`<pubDate>${expectedDate}</pubDate>`, "g"))?.length).toBe(2);
  });
});
