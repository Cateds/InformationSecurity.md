import { defineMdastPlugin } from "satteri";

const CALLOUTS = new Set(["note", "tip", "warning", "caution", "danger"]);

export function directivePlugin() {
  return defineMdastPlugin({
    name: "course-docs-directives",
    containerDirective(node, ctx) {
      if (!CALLOUTS.has(node.name)) return;
      ctx.setProperty(node, "data", {
        hName: "aside",
        hProperties: {
          className: ["callout", `callout-${node.name}`],
          "data-callout": node.name,
        },
      });
    },
  });
}
