import { describe, expect, test } from "bun:test";
import { normalizeBase, resolveBase, withBase, type SiteConfig } from "./config";

const config: SiteConfig = {
  title: "Course",
  description: "Course notes",
  lang: "en",
  repository: { owner: "example", name: "course.md" },
  sidebar: [],
};

describe("deployment base", () => {
  test("uses the site root outside a Pages build", () => {
    expect(resolveBase(config, {})).toBe("/");
  });

  test("derives a project-site base from the repository", () => {
    expect(resolveBase(config, { ASTRO_DEPLOY_TARGET: "github-pages" })).toBe("/course.md/");
  });

  test("keeps user and organization Pages sites at the root", () => {
    expect(
      resolveBase(
        { ...config, repository: { owner: "example", name: "example.github.io" } },
        { ASTRO_DEPLOY_TARGET: "github-pages" },
      ),
    ).toBe("/");
  });

  test("allows a synthetic verification base", () => {
    expect(resolveBase(config, { ASTRO_BASE: "__base-check__" })).toBe("/__base-check__/");
  });

  test("fails closed when Pages metadata is missing", () => {
    const { repository: _repository, ...configWithoutRepository } = config;
    expect(() =>
      resolveBase(
        configWithoutRepository,
        { ASTRO_DEPLOY_TARGET: "github-pages" },
      ),
    ).toThrow("requires siteConfig.repository");
  });
});

test("normalizes and applies base paths without changing external URLs", () => {
  expect(normalizeBase("/course/")).toBe("/course/");
  expect(withBase("part.1/lec1/", "/course/")).toBe("/course/part.1/lec1/");
  expect(withBase("/", "/course/")).toBe("/course/");
  expect(withBase("https://example.com", "/course/")).toBe("https://example.com");
});
