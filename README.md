# Information Security

Single-course documentation site built with Astro 7, Satteri, MathJax, Mermaid, and Solid islands.

Install dependencies:

```bash
bun install
bun run setup:browsers
```

Start the development server:

```bash
bun run dev
```

Build and index the site:

```bash
bun run build
```

Verify that every internal URL works below a GitHub Pages-style project subpath:

```bash
bun run build:subpath
```

The browser installed by `setup:browsers` is a project-local headless Chromium used only to render Mermaid SVG during builds. It does not read or modify installed browsers. Bun is the sole package manager and command runner for this project.
