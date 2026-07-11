import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { entryPathToId } from "./lib/routes";

const heroAction = z.object({
  label: z.string(),
  href: z.string(),
  primary: z.boolean().optional(),
});

const docs = defineCollection({
  loader: glob({
    base: "./docs",
    pattern: "**/*.{md,mdx}",
    generateId: ({ entry }) => entryPathToId(entry),
  }),
  schema: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    "card-bg": z.string().optional(),
    layout: z.enum(["doc", "home", "index"]).default("doc"),
    hero: z
      .object({
        title: z.string(),
        eyebrow: z.string().optional(),
        tagline: z.string().optional(),
        visual: z.enum(["security"]).optional(),
        actions: z.array(heroAction).optional(),
      })
      .optional(),
    toc: z
      .union([
        z.boolean(),
        z.object({
          minHeadingLevel: z.number().int().min(1).max(6).default(2),
          maxHeadingLevel: z.number().int().min(1).max(6).default(3),
        }),
      ])
      .default(true),
    sidebar: z
      .object({
        label: z.string().optional(),
        order: z.number().optional(),
        hidden: z.boolean().optional(),
      })
      .optional(),
  }),
});

export const collections = { docs };
