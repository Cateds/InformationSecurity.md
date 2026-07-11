import path from "node:path";
import { fileURLToPath } from "node:url";
import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";
import solid from "@astrojs/solid-js";
import { defineConfig } from "astro/config";
import siteConfig from "./site.config";
import { resolveBase } from "./src/config";
import { directivePlugin } from "./src/markdown/directives";
import { mathJaxSvgPlugin } from "./src/markdown/mathjax";
import { mermaidSvgPlugin } from "./src/markdown/mermaid";
import { relativeLinksPlugin } from "./src/markdown/relative-links";

const rootDirectory = fileURLToPath(new URL(".", import.meta.url));
const docsRoot = path.join(rootDirectory, "docs");
const base = resolveBase(siteConfig);

export default defineConfig({
  base,
  output: "static",
  trailingSlash: "always",
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "viewport",
  },
  integrations: [mdx(), solid()],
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
