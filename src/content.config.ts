import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const properties = defineCollection({
  loader: glob({ base: "./content/properties", pattern: "**/*.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      id: z.string(),
      title: z.string(),

      dealType: z.enum(["sale", "rent"]),
      propertyType: z.enum(["apartment", "villa", "commercial"]),

      publishDate: z
        .string()
        .or(z.date())
        .transform((val) => new Date(val)),

      expiryDate: z
        .string()
        .or(z.date())
        .optional()
        .transform((str) => (str ? new Date(str) : undefined)),

      status: z.enum(["available", "reserved", "sold", "rented"]).default("available"),

      pinned: z.boolean().default(false),

      province: z.string(),
      city: z.string(),
      district: z.string().optional(),
      neighborhood: z.string().optional(),

      latitude: z.number().optional(),
      longitude: z.number().optional(),

      area: z.number(),
      rooms: z.number(),
      floor: z.number().nullish(),
      totalFloors: z.number().nullish(),
      yearBuilt: z.number().nullish(),

      price: z.number(),
      deposit: z.number().nullish(),
      rent: z.number().nullish(),

      parking: z.boolean().default(false),
      elevator: z.boolean().default(false),
      storage: z.boolean().default(false),
      balcony: z.boolean().default(false),

      images: z.preprocess(
        (val: any) => (Array.isArray(val) ? val : undefined),
        z
          .array(
            z.object({
              src: image(),
              alt: z.string().default("cover image"),
            }),
          )
          .default([]),
      ),
    }),
});

export const collections = { properties };
