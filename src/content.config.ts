import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

function removeDupsAndLowerCase(array: string[]) {
  return [...new Set(array.map((str) => str.toLowerCase()))];
}

const titleSchema = z.string().max(60);

const baseSchema = z.object({
  title: titleSchema,
});

const post = defineCollection({
  loader: glob({ base: "./content/posts", pattern: "**/*.{md,mdx}" }),
  schema: ({ image }) =>
    baseSchema.extend({
      description: z.string().optional().default(""),
      
      // ساختار مد نظر شما + هندل کردن حالت بدون عکس
      // اگر ادمین عکسی انتخاب نکند، در فرانت‌متر { src: null } ذخیره می‌شود
      coverImage: z.preprocess(
        (val: any) => (val && val.src ? val : undefined), 
        z.object({
          src: image(),
          alt: z.string().default("cover image"),
        }).optional()
      ),

      // Boolean های واقعی (چون در Keystatic از checkbox استفاده کردیم)
      draft: z.boolean().default(false),
      english: z.boolean().default(false),
      pinned: z.boolean().default(false),
      
      ogImage: z.string().optional(),
      
      tags: z.array(z.string()).default([]).transform(removeDupsAndLowerCase),
      
      publishDate: z
        .string()
        .or(z.date())
        .transform((val) => new Date(val)),
        
      updatedDate: z
        .string()
        .or(z.date())
        .optional()
        .transform((str) => (str ? new Date(str) : undefined)),
    }),
});

const tag = defineCollection({
  loader: glob({ base: "./content/tags", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: titleSchema.optional(),
    description: z.string().optional(),
  }),
});

export const collections = { post, tag };