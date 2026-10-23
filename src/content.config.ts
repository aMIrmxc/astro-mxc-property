import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// تابعی برای جلوگیری از خطای NaN در فیلدهای عددی اختیاری
const safeNumber = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return null;
  // مدیریت حالتی که YAML آن را به صورت NaN عددی می‌خواند
  if (typeof val === "number" && isNaN(val)) return null;
  // مدیریت حالتی که YAML آن را به صورت رشته ".nan" یا "NaN" می‌خواند
  if (typeof val === "string" && val.toLowerCase().includes("nan")) return null;
  // تبدیل رشته‌های عددی به عدد واقعی
  if (typeof val === "string" && val.trim() !== "" && !isNaN(Number(val))) return Number(val);
  return val;
}, z.number().nullable().optional());

// تابعی برای محدودسازی سال ساخت
const safeYear = z.preprocess((val) => {
  if (val === null || val === undefined || val === "") return null;
  if (typeof val === "number" && isNaN(val)) return null;
  if (typeof val === "string" && val.toLowerCase().includes("nan")) return null;
  if (typeof val === "string" && val.trim() !== "" && !isNaN(Number(val))) return Number(val);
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
          // استفاده از safeNumber برای جلوگیری از خطای NaN در قیمت‌ها
          price: safeNumber,
          deposit: safeNumber,
          monthlyRent: safeNumber,
        })
      }),

      propertyType: z.enum(["apartment", "villa", "commercial"]),
      publishDate: z.coerce.date(),
      status: z.enum(["موجود", "فروخته‌شده", "اجاره‌رفته"]).default("موجود"),
      pinned: z.boolean().default(false),

      region: z.object({
        discriminant: z.string(),
        value: z.string()
      }).transform(data => ({
        province: data.discriminant,
        city: data.value
      })),

      district: z.number().optional().nullable(),

      latitude: z.number().min(-90).max(90).nullable().optional(),
      longitude: z.number().min(-180).max(180).nullable().optional(),

      coordinates: z.string().min(1, { message: "مختصات" }).transform((val, ctx) => {
        const cleanVal = val
          .replace(/[،]/g, ',')
          .replace(/\u200c|\u200d/g, ' ')
          .trim();

        const matches = cleanVal.match(/[-+]?\d*\.?\d+/g);

        if (matches && matches.length >= 2) {
          const lat = parseFloat(matches[0]);
//@ts-ignore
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
      }).optional(),

      // استفاده از توابع ایمن‌سازی عدد
      area: safeNumber, // area را هم safeNumber میکنیم تا اگر خالی شد خطا ندهد (با توجه به keystatic)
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
        
        instagramVideoLink: z.string().optional().nullable(),


        // ! فیلد اطلاعات اختصاصی مشاور آگهی (در صورت خالی بودن از مقادیر پیش‌فرض سایت استفاده می‌شود)
      agent: z
        .object({
          name: z.string().optional().nullable(),
          phone: z.string().optional().nullable(),
          whatsapp: z.string().optional().nullable(),
          telegram: z.string().optional().nullable(),
          bale: z.string().optional().nullable(),
        })
        .optional()
        .nullable(),
        
        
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