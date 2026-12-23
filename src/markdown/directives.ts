import { defineMdastPlugin } from "satteri";

const CALLOUTS = new Set(["note", "tip", "warning", "caution", "danger"]);

export function directivePlugin() {
  return defineMdastPlugin({
    name: "course-docs-directives",
    containerDirective(node, ctx) {
      if (!CALLOUTS.has(node.name)) return;
      const properties: Record<string, string | string[]> = {
        className: ["callout", `callout-${node.name}`],
        "data-callout": node.name,
      };
      const first = node.children[0];
      if (first?.type === "paragraph" && first.data?.directiveLabel === true) {
        const label = ctx.textContent(first).trim();
        if (label) properties["data-callout-label"] = label;
        ctx.removeNode(first);
      }
      ctx.setProperty(node, "data", {
        hName: "aside",
        hProperties: properties,
      });
    },
  });
}
