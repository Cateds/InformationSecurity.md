export type SidebarPage = string;

export interface SidebarAutogenerate {
  directory: string;
}

export interface SidebarGroup {
  label: string;
  items?: SidebarEntry[];
  autogenerate?: SidebarAutogenerate;
  collapsed?: boolean;
}

export type SidebarEntry = SidebarPage | SidebarGroup;

export interface SiteRepository {
  owner: string;
  name: string;
}

export interface SiteAction {
  label: string;
  href: string;
}

export interface SiteConfig {
  title: string;
  description: string;
  lang: string;
  origin?: string;
  repository?: SiteRepository;
  sidebar: SidebarEntry[];
  headerLinks?: SiteAction[];
}

export function defineSiteConfig(config: SiteConfig): SiteConfig {
  return config;
}

export function resolveBase(config: SiteConfig, env: NodeJS.ProcessEnv = process.env): string {
  const explicitBase = env.ASTRO_BASE;
  if (explicitBase) return normalizeBase(explicitBase);

  if (env.ASTRO_DEPLOY_TARGET !== "github-pages") return "/";

  const repository = config.repository;
  if (!repository) {
    throw new Error(
      "ASTRO_DEPLOY_TARGET=github-pages requires siteConfig.repository or an explicit ASTRO_BASE.",
    );
  }

  return repository.name.endsWith(".github.io") ? "/" : normalizeBase(repository.name);
}

export function productionBase(config: SiteConfig): string {
  const repository = config.repository;
  if (!repository) return "/";
  return repository.name.endsWith(".github.io") ? "/" : normalizeBase(repository.name);
}

export function normalizeBase(base: string): string {
  const segment = base.trim().replace(/^\/+|\/+$/g, "");
  return segment ? `/${segment}/` : "/";
}

export function withBase(pathname: string, base: string): string {
  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(pathname) || pathname.startsWith("//")) {
    return pathname;
  }

  const normalizedBase = normalizeBase(base);
  const normalizedPath = pathname.replace(/^\/+/, "");

  if (!normalizedPath) return normalizedBase;
  return `${normalizedBase}${normalizedPath}`;
}
