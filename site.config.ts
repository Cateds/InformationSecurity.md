import { defineSiteConfig } from "./src/config";

export default defineSiteConfig({
  title: "Information Security",
  description:
    "Lecture notes for Information Security, 2026-2027 Autumn, Glasgow College, UESTC.",
  lang: "zh-CN",
  origin: "https://cateds.github.io",
  repository: {
    owner: "Cateds",
    name: "InformationSecurity.md",
  },
  headerLinks: [
    {
      label: "GitHub",
      href: "https://github.com/Cateds/InformationSecurity.md",
    },
  ],
  sidebar: [
    { label: "Preface", autogenerate: { directory: "preface" } },
    { label: "Part.1", autogenerate: { directory: "part.1" } },
    { label: "Part.2", autogenerate: { directory: "part.2" } },
    { label: "Tutorials", autogenerate: { directory: "tutorials" } },
    { label: "Extra", autogenerate: { directory: "extra" } },
  ],
});
