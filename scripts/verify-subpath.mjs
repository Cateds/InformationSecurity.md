import fs from "node:fs/promises";
import path from "node:path";

const base = "/__base-check__/";
const dist = path.resolve("dist");
const failures = [];

for await (const file of walk(dist)) {
  if (!/\.(?:html|css|js)$/.test(file)) continue;
  const source = await fs.readFile(file, "utf8");
  const publicReferences = [
    ...source.matchAll(/(?:href|src|action)=["'](\/[^"']*)["']/g),
    ...source.matchAll(/url\(["']?(\/[^)'"\s]*)/g),
  ];

  for (const match of publicReferences) {
    const url = match[1];
    if (url && !url.startsWith(base)) {
      failures.push(`${path.relative(dist, file)}: ${url}`);
    }
  }
}

const rootPage = await fs.readFile(path.join(dist, "index.html"), "utf8");
if (!rootPage.includes(`href="${base}`)) {
  failures.push(`index.html: no links use the synthetic base ${base}`);
}

if (failures.length) {
  console.error(`Subpath verification failed:\n${failures.join("\n")}`);
  process.exit(1);
}

console.log(`Subpath verification passed for ${base}`);

async function* walk(directory) {
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(target);
    else if (entry.isFile()) yield target;
  }
}
