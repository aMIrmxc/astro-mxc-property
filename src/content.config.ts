// src/content.config.ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const properties = defineCollection({
  loader: glob({ base: "./content/properties", pattern: "**/index.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),

      // دریافت دیتای شرطی قیمت از Keystatic
      deal: z.object({
        discriminant: z.enum(["sale", "rent"]),
        value: z.object({
          price: z.number().optional().nullable(),
          deposit: z.number().optional().nullable(),
          monthlyRent: z.number().optional().nullable(),
        })
      }),

      propertyType: z.enum(["apartment", "villa", "commercial"]),

      publishDate: z.coerce.date(),

      status: z.enum(["available", "sold", "rented"]).default("available"),
      pinned: z.boolean().default(false),

      province: z.string(),
      city: z.string(),
      district: z.string().optional().nullable(),

      latitude: z.number().nullable(),
      longitude: z.number().nullable(),

      area: z.number(),
      rooms: z.number().optional(),
      floor: z.number().optional().nullable(),
      totalFloors: z.number().optional().nullable(),
      yearBuilt: z.number().optional().nullable(),
      
      buildingDirection: z.enum(['شمالی', 'جنوبی', 'شرقی', 'غربی', 'نامشخص']).optional().nullable(),

      hasParking: z.boolean().default(false),
      hasElevator: z.boolean().default(false),
      hasStorage: z.boolean().default(false),
      hasBalcony: z.boolean().default(false),



      // گروه امکانات تکمیلی
      additionalFeatures: z.object({
        coolingHeating: z.string().optional().nullable(),
        floorMaterial: z.string().optional().nullable(),
        restroom: z.string().optional().nullable(),
        waterHeater: z.string().optional().nullable(),
        documentStatus: z.string().optional().nullable(),
        amenities: z.string().optional().nullable(),
      }).optional(),



      images: z
        .preprocess(
          // مرحله ۱: پاک‌سازی داده‌های خروجی از Keystatic
          (val: any) => {
            // اگر آرایه نبود، یک آرایه خالی برگردان
            if (!Array.isArray(val)) return [];
            // مقادیر null، undefined یا خالی را فیلتر کن (حذف کن)
            return val.filter((item) => item !== null && item !== undefined && item !== "");
          },
          // مرحله ۲: اعتبارسنجی مقادیرِ باقی‌مانده به عنوان عکس در Astro
          z.array(image())
        )
        .default([])
        // مرحله ۳: تبدیل به فرمت دلخواه برای استفاده در کامپوننت‌ها
        .transform((imgs) =>
          imgs.map((src) => ({
            src,
            alt: "تصویر ملک",
          }))
        ),
    }),
});

export const collections = { properties };