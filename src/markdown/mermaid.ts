import { defineMdastPlugin } from "satteri";

let renderQueue: Promise<void> = Promise.resolve();

const configuredBrowser = process.env.MERMAID_BROWSER_PATH;
if (!configuredBrowser) process.env.PLAYWRIGHT_BROWSERS_PATH ??= "0";

const rendererPromise = import("mermaid-isomorphic").then(({ createMermaidRenderer }) =>
  createMermaidRenderer(
    configuredBrowser ? { launchOptions: { executablePath: configuredBrowser } } : {},
  ),
);

export async function renderMermaid(source: string): Promise<string> {
  const task = renderQueue.then(async () => {
    const renderer = await rendererPromise;
    const [result] = await renderer([source], {
      mermaidConfig: {
        startOnLoad: false,
        securityLevel: "strict",
        htmlLabels: false,
        theme: "base",
        themeVariables: {
          background: "transparent",
          fontFamily: '"Inter Variable", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", sans-serif',
          primaryColor: "#f1f1ef",
          primaryTextColor: "#20201f",
          primaryBorderColor: "#868681",
          lineColor: "#62625e",
          secondaryColor: "#fafaf8",
          tertiaryColor: "#e5e5e1",
          clusterBkg: "#fafaf8",
          clusterBorder: "#b8b8b2",
          edgeLabelBackground: "#fafaf8",
          textColor: "#20201f",
        },
        flowchart: {
          curve: "basis",
          htmlLabels: false,
          padding: 20,
          nodeSpacing: 40,
          rankSpacing: 44,
        },
      },
    });

    if (!result) throw new Error("Mermaid returned no render result.");
    if (result.status === "rejected") throw result.reason;
    return result.value.svg;
  });

  renderQueue = task.then(
    () => undefined,
    () => undefined,
  );

  return task;
}

export function mermaidSvgPlugin() {
  return defineMdastPlugin({
    name: "course-docs-mermaid-svg",
    async code(node, ctx) {
      if (node.lang?.toLowerCase() !== "mermaid") return;

      try {
        const svg = await renderMermaid(node.value);
        return {
          rawHtml: `<figure class="mermaid-diagram" data-pagefind-ignore>${svg}</figure>`,
        };
      } catch (error) {
        ctx.report({
          message: `Mermaid could not render this diagram: ${errorMessage(error)}`,
          node,
          severity: "warning",
        });
        return {
          rawHtml: `<pre class="mermaid-error"><code>${escapeHtml(node.value)}</code></pre>`,
        };
      }
    },
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
