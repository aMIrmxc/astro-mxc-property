// src/content.config.ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// تابعی برای جلوگیری از خطای NaN در فیلدهای عددی اختیاری
const safeNumber = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number" && isNaN(val)) return null;
  return val;
}, z.number().nullable().optional());

// تابعی برای محدودسازی سال ساخت
const safeYear = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number" && isNaN(val)) return null;
  return val;
}, z.number().min(1300).max(1500).nullable().optional());

const properties = defineCollection({
  loader: glob({ base: "./content/properties", pattern: "**/index.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),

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

            // تبدیل فیلد ترکیبی location به دو فیلد province و city مجزا
      region: z.object({
        discriminant: z.string(),
        value: z.string()
      }).transform(data => ({
        province: data.discriminant,
        city: data.value
      })),

      district: z.string().optional().nullable(),

      latitude: z.number().min(-90).max(90).nullable().optional(),
      longitude: z.number().min(-180).max(180).nullable().optional(),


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


        
      // استفاده از توابع ایمن‌سازی عدد برای جلوگیری از NaN
      area: z.number(),
      rooms: safeNumber,
      floor: safeNumber,
      totalFloors: safeNumber,
      yearBuilt: safeYear,
      
      hasParking: z.boolean().default(false),
      hasElevator: z.boolean().default(false),
      hasStorage: z.boolean().default(false),
      hasBalcony: z.boolean().default(false),

      additionalFeatures: z.object({
        coolingHeating: z.string().optional().nullable(),
        floorMaterial: z.string().optional().nullable(),
        restroom: z.string().optional().nullable(),
        waterHeater: z.string().optional().nullable(),
        documentStatus: z.string().optional().nullable(),
        amenities: z.string().optional().nullable(),
      }).optional(),

        // فیلد جدید برای کنترل ایندکس شدن در گوگل
        indexInSearch: z.boolean().default(true),

        adminNote: z.string().optional().nullable(),

        
      images: z
        .preprocess(
          (val: any) => {
            if (!Array.isArray(val)) return [];
            return val.filter((item) => item !== null && item !== undefined && item !== "");
          },
          z.array(image())
        )
        .default([])
        .transform((imgs) =>
          imgs.map((src) => ({
            src,
            alt: "تصویر ملک",
          }))
        ),
    }),
});

export const collections = { properties };