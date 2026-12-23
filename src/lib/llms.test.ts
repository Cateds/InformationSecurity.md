import { describe, expect, test } from "bun:test";
import type { SiteConfig } from "../config";
import type { DocumentGraph, DocumentPage } from "./documents";
import { createLlmsFull, createLlmsIndex, rewriteLlmsBodyLinks } from "./llms";

const origin = "https://example.com";
const base = "/InformationSecurity.md/";
const assetBase = `${origin}${base.slice(0, -1)}`;
const images = {
  "/docs/content/assets/diagram.png": { src: "/_astro/diagram.xyz.webp" },
};

const config: SiteConfig = {
  title: "InfoSec",
  description: "Course notes",
  lang: "zh-CN",
  origin,
  repository: { owner: "Cateds", name: "InformationSecurity.md" },
  sidebar: [],
};

describe("llms generators", () => {
  test("rewrites relative document links, fragments, and images in raw Markdown", () => {
    const input = [
      "See [Ch.2](./chap2.md#经典密码) and [here](#小节).",
      "",
      "![diagram](assets/diagram.png)",
      "",
      "[External](https://example.org/doc)",
    ].join("\n");

    const output = rewriteLlmsBodyLinks(input, {
      sourceId: "content/chap1",
      origin,
      base,
      images,
    });

    expect(output).toContain(`[Ch.2](${assetBase}/content/chap2/#经典密码)`);
    expect(output).toContain(`[here](${assetBase}/content/chap1/#小节)`);
    expect(output).toContain(`![diagram](${assetBase}/_astro/diagram.xyz.webp)`);
    expect(output).toContain("[External](https://example.org/doc)");
  });

  test("emits absolute production URLs in llms.txt and llms-full.txt", () => {
    const page = {
      id: "content/chap1",
      route: "content/chap1",
      pathname: "/content/chap1/",
      title: "Chapter 1",
      wordCount: 10,
      readingMinutes: 1,
      entry: {
        body: "Read [next](./chap2.md) and ![fig](assets/diagram.png).",
        data: { description: "Intro" },
      },
    } as unknown as DocumentPage;

    const graph = {
      pages: [page],
      pagesById: new Map(),
      sidebar: [],
      orderedPages: [page],
    } as DocumentGraph;

    const index = createLlmsIndex(graph, config);
    expect(index).toContain(`- [Chapter 1](${assetBase}/content/chap1/): Intro`);
    expect(index).toContain(`- [Full course content](${assetBase}/llms-full.txt)`);

    const full = createLlmsFull(graph, config, images);
    expect(full).toContain(`Source: ${assetBase}/content/chap1/`);
    expect(full).toContain(`[next](${assetBase}/content/chap2/)`);
    expect(full).toContain(`![fig](${assetBase}/_astro/diagram.xyz.webp)`);
  });
});
