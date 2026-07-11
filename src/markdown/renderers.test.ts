import { describe, expect, test } from "bun:test";
import { markdownToHtml } from "satteri";
import { mathJaxSvgPlugin } from "./mathjax";
import { mermaidSvgPlugin } from "./mermaid";

describe("build-time renderers", () => {
  test("renders inline and display TeX to accessible SVG", async () => {
    const result = await markdownToHtml(
      "Inline $x^2$ and display:\n\n$$\n\\begin{aligned} y &= x + 1 \\\\ z &= y^2 \\end{aligned}\n$$",
      {
        features: { math: true },
        mdastPlugins: [mathJaxSvgPlugin],
      },
    );

    expect(result.html).toContain('class="math math-inline"');
    expect(result.html).toContain('class="math math-display"');
    expect(result.html).toContain('jax="SVG"');
    expect(result.html).toContain("<svg");
  }, 20_000);

  test("renders Mermaid code blocks to static SVG", async () => {
    const result = await markdownToHtml("```mermaid\nflowchart LR\n  A --> B\n```", {
      mdastPlugins: [mermaidSvgPlugin],
    });

    expect(result.html).toContain('class="mermaid-diagram"');
    expect(result.html).toContain("<svg");
    expect(result.html).not.toContain("<pre");
  }, 20_000);
});
