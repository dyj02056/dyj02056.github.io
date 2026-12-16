import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: ({ image }) =>
    z.object({
      order: z.number().int().min(1).max(7),
      title: z.string(),
      subtitle: z.string(),
      period: z.string(),
      team: z.string(),
      role: z.string(),
      version: z.string().optional(),
      tags: z.array(z.string()),
      icon: z.enum(["shield", "radar", "wifi", "grid", "sql", "chat", "doc"]),
      category: z.array(z.enum(["ai", "security"])).min(1),
      highlight: z.string(),
      stamp: z.string(),
      links: z.array(z.object({ label: z.string(), href: z.string() })),
      metrics: z.array(
        z.object({
          label: z.string(),
          value: z.string(),
          ratio: z.number().min(0).max(1).optional(),
        }),
      ),
      shots: z.array(z.object({ src: image(), caption: z.string() })).min(1),
      structure: image(),
      structureAlt: z.string(),
    }),
});

export const collections = { projects };
