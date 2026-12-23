import path from "node:path";
import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";
import solid from "@astrojs/solid-js";
import type { AstroIntegration } from "astro";
import { defineConfig } from "astro/config";
import siteConfig from "./site.config";
import { resolveBase } from "./src/config";
import { syncMathImages } from "./src/lib/math-images";
import { syncMermaidImages } from "./src/lib/mermaid-images";
import { directivePlugin } from "./src/markdown/directives";
import { mathJaxSvgPlugin } from "./src/markdown/mathjax";
import { mermaidSvgPlugin } from "./src/markdown/mermaid";
import { relativeLinksPlugin } from "./src/markdown/relative-links";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const docsRoot = path.join(rootDirectory, "docs");
const base = resolveBase(siteConfig);

function feedAssets(): AstroIntegration {
  return {
    name: "course-docs:feed-assets",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const outRoot = fileURLToPath(dir);
        const [mathCount, diagramCount] = await Promise.all([
          syncMathImages({ contentDir: docsRoot, outDir: path.join(outRoot, "math") }),
          syncMermaidImages({ contentDir: docsRoot, outDir: path.join(outRoot, "diagrams") }),
        ]);
        logger.info(`generated ${mathCount} math SVGs and ${diagramCount} mermaid SVGs`);
      },
    },
  };
}

export default defineConfig({
  ...(siteConfig.origin ? { site: siteConfig.origin } : {}),
  base,
  output: "static",
  trailingSlash: "always",
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  integrations: [mdx(), solid(), feedAssets()],
  markdown: {
    syntaxHighlight: {
      type: "shiki",
      excludeLangs: ["mermaid"],
    },
    shikiConfig: {
      themes: {
        light: "github-light",
        dark: "github-dark",
      },
      defaultColor: false,
      wrap: true,
    },
    processor: satteri({
      features: {
        math: true,
        directive: true,
        headingAttributes: true,
      },
      mdastPlugins: [
        relativeLinksPlugin({ docsRoot, base }),
        directivePlugin,
        mathJaxSvgPlugin,
        mermaidSvgPlugin,
      ],
    }),
  },
  vite: {
    resolve: {
      alias: {
        "@components": path.join(rootDirectory, "src/components"),
        "@lib": path.join(rootDirectory, "src/lib"),
        "@styles": path.join(rootDirectory, "src/styles"),
      },
    },
  },
});
