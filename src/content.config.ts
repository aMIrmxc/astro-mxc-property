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

      status: z.enum(["موجود", "فروخته‌شده", "اجاره‌رفته"]).default("موجود"),
      pinned: z.boolean().default(false),

      province: z.string(),
      city: z.string(),
      district: z.string().optional().nullable(),

        latitude: z
    .number()
    .min(-90, { message: "عرض جغرافیایی نمی‌تواند کمتر از -90 باشد" })
    .max(90, { message: "عرض جغرافیایی نمی‌تواند بیشتر از 90 باشد" })
    .nullable(),

  longitude: z
    .number()
    .min(-180, { message: "طول جغرافیایی نمی‌تواند کمتر از -180 باشد" })
    .max(180, { message: "طول جغرافیایی نمی‌تواند بیشتر از 180 باشد" })
    .nullable(),


  coordinates: z.string().min(1, { message: "مختصات" }).transform((val, ctx) => {
    // ۱. نرمال‌سازی ورودی: تبدیل ویرگول فارسی به انگلیسی و حذف نیم‌فاصله‌ها
    const cleanVal = val
      .replace(/[،]/g, ',')
      .replace(/\u200c|\u200d/g, ' ')
      .trim();

    // ۲. استخراج اعداد (اعشاری یا صحیح، مثبت یا منفی) با رگکس
    const matches = cleanVal.match(/[-+]?\d*\.?\d+/g);

    if (matches && matches.length >= 2) {
      const lat = parseFloat(matches[0]);
//@ts-ignore
      const lng = parseFloat(matches[1]);

      // ۳. اعتبارسنجی محدوده جغرافیایی (اختیاری اما بسیار مفید)
      if (isNaN(lat) || lat < -90 || lat > 90) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "عرض جغرافیایی (عدد اول) نامعتبر است (باید بین -90 تا 90 باشد)",
        });
        return z.NEVER;
      }

      if (isNaN(lng) || lng < -180 || lng > 180) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "طول جغرافیایی (عدد دوم) نامعتبر است (باید بین -180 تا 180 باشد)",
        });
        return z.NEVER;
      }

      return { lat, lng };
    }

    // ۴. اگر عددی پیدا نشد
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "فرمت مختصات نامعتبر است. مثال صحیح: 32.632486,51.697940",
    });
    return z.NEVER;
  }).optional(),
        // مثال استفاده درون کد:
        // const latitude = data.coordinates.lat;
        // const longitude = data.coordinates.lng;



      area: z.number(),
      rooms: z.number().optional(),
      floor: z.number().optional().nullable(),
      totalFloors: z.number().optional().nullable(),
      yearBuilt: z.number().optional().nullable(),
      
      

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