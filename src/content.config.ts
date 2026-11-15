import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// ==========================================
// 🛠️ توابع کمکی هوشمند برای حذف null و ""
// ==========================================

// تبدیل مقادیر خالی، null، NaN به undefined (حذف کامل فیلد عددی)
const safeNumber = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  if (typeof val === "number") return isNaN(val) ? undefined : val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "" || trimmed.toLowerCase().includes("nan")) return undefined;
    const parsed = Number(trimmed);
    return isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}, z.number().optional());

// اعتبارسنجی سال ساخت با پاک‌سازی خودکار
const safeYear = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;
  if (typeof val === "number") return isNaN(val) ? undefined : val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed === "" || trimmed.toLowerCase().includes("nan")) return undefined;
    const parsed = Number(trimmed);
    return isNaN(parsed) ? undefined : parsed;
  }
  return undefined;
}, z.number().min(1300).max(1500).optional());

// تبدیل استرینگ‌های خالی یا null به undefined (حذف کامل فیلد متنی)
const cleanString = z.preprocess((val) => {
  if (val === null || val === undefined) return undefined;
  if (typeof val === "string") {
    const trimmed = val.trim();
    return trimmed === "" ? undefined : trimmed;
  }
  return val;
}, z.string().optional());

// تبدیل ایمن تاریخ (مدیریت مقادیر خالی ""، null، اشیاء نامعتبر و جایگزینی با تاریخ روز)
const safeDate = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return undefined;

  // در صورتی که ورودی از قبل شیء تاریخ باشد
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? undefined : val;
  }

  // در صورتی که ورودی رشته یا عدد تایم‌استمپ باشد
  if (typeof val === "string" || typeof val === "number") {
    if (typeof val === "string" && val.trim() === "") return undefined;
    const parsedDate = new Date(val);
    return isNaN(parsedDate.getTime()) ? undefined : parsedDate;
  }

  // اگر آبجکت خالی یا هر داده نامعتبر دیگری ارسال شده بود
  return undefined;
}, z.date().default(() => new Date()));

// ==========================================
// 📦 اسکیما کالکشن املاک (Properties)
// ==========================================

const properties = defineCollection({
  loader: glob({ base: "./content/properties", pattern: "**/index.{md,mdx}" }),
  schema: ({ image }) =>
    z.object({
      slugId: z.string().optional().nullable(),
      title: z.string(),

      // اگر خالی یا نال بود مقدار default قرار می‌گیرد
      agent: z
        .preprocess((val) => {
          if (!val || typeof val !== "string" || val.trim() === "") return "default";
          return val;
        }, z.string())
        .default("default"),

      // مدیریت هوشمند مقادیر معامله و حذف فیلدهای خالی از value
      deal: z.object({
        discriminant: z.enum(["sale", "rent"]),
        value: z
          .object({
            price: safeNumber,
            deposit: safeNumber,
            monthlyRent: safeNumber,
          })
          .transform((val) => {
            // حذف فیلدهایی که در نوع معامله مقدار ندارند
            const cleaned: Record<string, number> = {};
            if (val.price !== undefined) cleaned.price = val.price;
            if (val.deposit !== undefined) cleaned.deposit = val.deposit;
            if (val.monthlyRent !== undefined) cleaned.monthlyRent = val.monthlyRent;
            return cleaned;
          }),
      }),

      propertyType: z.enum(["apartment", "villa", "commercial"]),
      publishDate: safeDate,
      status: z.enum(["موجود","فروخته شد","اجاره‌ شد"]).default("موجود"),
      pinned: z.boolean().default(false),

      region: z
        .object({
          discriminant: z.string(),
          value: z.string(),
        })
        .transform((data) => ({
          province: data.discriminant,
          city: data.value,
        })),

      district: safeNumber,
      neighborhood: z.string().optional(),

      latitude: safeNumber,
      longitude: safeNumber,

      // پارس مختصات به همراه نادیده‌گرفتن ایمن مقادیر خالی یا نال
      coordinates: z
        .preprocess((val) => {
          if (val === null || val === undefined) return undefined;
          if (typeof val === "string") {
            const trimmed = val.trim();
            return trimmed === "" ? undefined : trimmed;
          }
          return undefined;
        }, z.string().optional())
        .transform((val, ctx) => {
          if (!val) return undefined; // در صورت خالی بودن بدون خطا undefined می‌شود

          const cleanVal = val
            .replace(/[،]/g, ",")
            .replace(/\u200c|\u200d/g, " ")
            .trim();

          const matches = cleanVal.match(/[-+]?\d*\.?\d+/g);

          if (matches && matches.length >= 2) {
            const lat = parseFloat(matches[0]);
            const lng = parseFloat(matches[1]);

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

          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "فرمت مختصات نامعتبر است. مثال صحیح: 32.632486,51.697940",
          });
          return z.NEVER;
        }),

      area: safeNumber,
      builtArea: safeNumber,
      rooms: safeNumber,
      floor: safeNumber,
      totalFloors: safeNumber,
      yearBuilt: safeYear,

      hasParking: z.boolean().default(false),
      hasElevator: z.boolean().default(false),
      hasStorage: z.boolean().default(false),
      hasBalcony: z.boolean().default(false),

      additionalFeatures: z
        .preprocess((val) => {
          if (!val || typeof val !== "object") return undefined;
          return val;
        }, z.object({
          coolingHeating: cleanString,
          floorMaterial: cleanString,
          restroom: cleanString,
          waterHeater: cleanString,
          documentStatus: cleanString,
          amenities: cleanString,
        }).optional())
        .transform((obj) => {
          if (!obj) return undefined;
          
          // اگر تمام گزینه‌های داخلی خالی باشند، کل آبجکت حذف می‌شود
          const hasAny = Object.values(obj).some((v) => v !== undefined);
          if (!hasAny) return undefined;

          // فقط فیلدهای پر شده باقی می‌مانند
          const cleaned: Record<string, string> = {};
          for (const [k, v] of Object.entries(obj)) {
            if (v !== undefined) cleaned[k] = v;
          }
          return cleaned;
        }).optional(),

      indexInSearch: z.boolean().default(true),
      adminNote: cleanString,
      instagramVideoLink: cleanString,

      images: z
        .preprocess((val: any) => {
          if (!Array.isArray(val)) return [];
          return val.filter((item) => item !== null && item !== undefined && item !== "");
        }, z.array(image()))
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