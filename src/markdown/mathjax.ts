import MathJax from "mathjax";
import { defineMdastPlugin, type MdastVisitorContext } from "satteri";

type MathJaxInstance = Awaited<ReturnType<typeof MathJax.init>>;

let mathJaxPromise: Promise<MathJaxInstance> | undefined;

function getMathJax(): Promise<MathJaxInstance> {
  return (mathJaxPromise ??= MathJax.init({
    loader: {
      load: ["input/tex", "output/svg"],
    },
    output: {
      displayOverflow: "overflow",
      linebreaks: { inline: false },
    },
    svg: {
      fontCache: "local",
    },
  }));
}

async function renderMath(value: string, display: boolean): Promise<string> {
  const mathJax = await getMathJax();
  const node = await mathJax.tex2svgPromise(value, { display });
  return mathJax.startup.adaptor.serializeXML(node);
}

export function mathJaxSvgPlugin() {
  return defineMdastPlugin({
    name: "course-docs-mathjax-svg",
    async math(node, ctx) {
      return renderMathNode(node.value, true, ctx);
    },
    async inlineMath(node, ctx) {
      return renderMathNode(node.value, false, ctx);
    },
  });
}

async function renderMathNode(
  value: string,
  display: boolean,
  ctx: MdastVisitorContext,
) {
  try {
    const svg = (await renderMath(value, display)).replace(
      "<mjx-container ",
      '<mjx-container aria-hidden="true" ',
    );
    const tag = display ? "div" : "span";
    return {
      type: "html" as const,
      value: `<${tag} class="math math-${display ? "display" : "inline"}" role="math" aria-label="TeX: ${escapeAttribute(value)}">${svg}</${tag}>`,
    };
  } catch (error) {
    const message = `MathJax could not render ${display ? "display" : "inline"} math: ${errorMessage(error)}`;
    ctx.report({ message, severity: "warning" });
    console.warn(`[docs] ${message}`);
    return display
      ? { type: "code" as const, lang: "math-error", value }
      : { type: "inlineCode" as const, value };
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
