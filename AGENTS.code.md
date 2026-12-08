# مستندات و دستورالعمل توسعه پروژه Astro MXC Property

## هدف و معماری پروژه

این پروژه بر پایه معماری **Static** و **Jamstack** یک وب‌سایت آگهی املاک برای مشاوران املاک است که به مشاوران املاک فروخته خواد شد و مشاوران املاک سفارش طراحی سایت خود را می‌دهند و از روی این پروژه سایتشان ساخته می‌شود و آن‌ها می‌توانند از طریق پنل Sveltia CMS فایل‌های املاکشان را در سایتشان بارگذاری کنند و در معرض دید بازدیدکنندگان املاک بگذارند.

---

## تنظیمات اختصاصی مشتری (`src/site.config.ts` و `src/data/settings.ts`)

### `src/site.config.ts` (در سورس پروژه — منبع واحد تنظیمات سایت و مشتری)

```ts
import type { SiteConfig } from "@/types";

export const siteConfig: SiteConfig = {
	repo: "amirmxc/astro-mxc-property", // GitHub repository (owner/repo)
	domain: "amlakparsi.ir", // custom domain without protocol
	lang: "fa", // fa, en
	noindexPaths: [], // paths that should not be indexed
	maxAllowedProperties: 10000, // maximum number of properties to publish
	description: "An opinionated starter theme for Astro",
	date: {
		options: {
			day: "numeric",
			month: "short",
			year: "numeric",
		},
	},
};
```

> اسکریپت `scripts/apply-Config.js` با اجرای `node --experimental-strip-types` این فایل را مستقیماً import می‌کند؛ بنابراین `repo` و `domain` همیشه از همین منبع خوانده می‌شوند.

### `src/data/settings.ts`

```ts
import { siteConfig } from "@/site.config";
import type { SiteLang } from "@/types";

export type { SiteLang } from "@/types";

const cfg = siteConfig;

// دامنه خالص (بدون پروتوکل/اسلش انتهایی)؛ برای فایل دست‌ساز هم دفاعی نرمال می‌کنیم
const rawDomain = String(cfg.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "")
	.toLowerCase();

// اولویت با siteUrl است (شامل fallback workers.dev برای مشتریان بدون دامنه)
const rawSiteUrl = String(cfg.siteUrl ?? "")
	.trim()
	.replace(/\/+$/, "");

const resolvedSiteUrl = rawSiteUrl
	? /^https?:\/\//.test(rawSiteUrl)
		? rawSiteUrl
		: `https://${rawSiteUrl}`
	: rawDomain
		? `https://${rawDomain}`
		: "";

if (!resolvedSiteUrl) {
	console.warn(
		"⚠️ [settings] siteUrl خالی است: نه domain ثبت شده و نه fallback workers.dev (WORKERS_SUBDOMAIN). sitemap/robots/canonical بدون آدرس مطلق درست کار نمی‌کنند.",
	);
}

const resolvedMaxProperties = cfg.maxAllowedProperties ?? cfg.maxProperties;

const rawLang = String(cfg.lang ?? "fa")
	.trim()
	.toLowerCase();
export const lang: SiteLang = rawLang === "en" ? "en" : "fa";
export const isRtl = lang === "fa";
export const dir: "rtl" | "ltr" = isRtl ? "rtl" : "ltr";

const rawCurrency = String(cfg.currency ?? "").trim();
export const currency = rawCurrency || (lang === "fa" ? "تومان" : "$");

export const domain = rawDomain;
export const siteUrl = resolvedSiteUrl;
export const workerName = String(cfg.workerName ?? "")
	.trim()
	.toLowerCase();
export const repo = String(cfg.repo ?? "").trim();
export const noindexPaths = Array.isArray(cfg.noindexPaths) ? cfg.noindexPaths : [];
export const maxProperties = resolvedMaxProperties;
export const maxAllowedProperties = resolvedMaxProperties;

export default cfg;
```

_(در `astro.config.ts`، تنظیم `robotsTxt` از `sitemap: Boolean(siteUrl) && !blockAllIndexing` پشتیبانی می‌کند و در صورت وجود `"/"` در `noindexPaths` — مناسب سایت‌های تست `*.workers.dev` — به‌طور خودکار `Disallow: /` اعمال می‌شود.)_

---

## تعریف کالکشن املاک در `src/content.config.ts`

```ts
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
		if (trimmed === "" || trimmed.toLowerCase().includes("nan"))
			return undefined;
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
		if (trimmed === "" || trimmed.toLowerCase().includes("nan"))
			return undefined;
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

// ==========================================
// 📦 اسکیما کالکشن املاک (Properties)
// ==========================================

const properties = defineCollection({
	loader: glob({ base: "./content/properties", pattern: "**/index.{md,mdx}" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),

			// اگر خالی یا نال بود مقدار default قرار می‌گیرد
			agent: z
				.preprocess((val) => {
					if (!val || typeof val !== "string" || val.trim() === "")
						return "default";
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
						if (val.monthlyRent !== undefined)
							cleaned.monthlyRent = val.monthlyRent;
						return cleaned;
					}),
			}),

			propertyType: z.enum(["apartment", "villa", "commercial"]),
			publishDate: z.coerce.date().default(() => new Date()),
			status: z.enum(["موجود", "فروخته شد", "اجاره‌ شد"]).default("موجود"),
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
								message:
									"عرض جغرافیایی (عدد اول) نامعتبر است (باید بین -90 تا 90 باشد)",
							});
							return z.NEVER;
						}

						if (isNaN(lng) || lng < -180 || lng > 180) {
							ctx.addIssue({
								code: z.ZodIssueCode.custom,
								message:
									"طول جغرافیایی (عدد دوم) نامعتبر است (باید بین -180 تا 180 باشد)",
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

			// مشخصات تکمیلی: اگر نال یا فاقد مقدار باشد، کلاً حذف می‌شود
			additionalFeatures: z
				.preprocess(
					(val) => {
						if (!val || typeof val !== "object") return undefined;
						return val;
					},
					z.object({
						coolingHeating: cleanString,
						floorMaterial: cleanString,
						restroom: cleanString,
						waterHeater: cleanString,
						documentStatus: cleanString,
						amenities: cleanString,
					}),
				)
				.optional()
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
				}),

			indexInSearch: z.boolean().default(true),
			adminNote: cleanString,
			instagramVideoLink: cleanString,

			images: z
				.preprocess((val: any) => {
					if (!Array.isArray(val)) return [];
					return val.filter(
						(item) => item !== null && item !== undefined && item !== "",
					);
				}, z.array(image()))
				.default([])
				.transform((imgs) =>
					imgs.map((src) => ({
						src,
						alt: "تصویر ملک",
					})),
				),
		}),
});

export const collections = { properties };
```

---

## توابع کمکی املاک (`src/utils/property.ts`)

```ts
import type { CollectionEntry } from "astro:content";
import {
	toPersianDigits,
	formatPersianNumber,
	formatPersianPrice,
} from "./numbers";

export type Property = CollectionEntry<"properties">;

// ۱. دیکشنری‌های استاندارد و تمیز (بدون فاصله‌های اضافی در ابتدا یا انتها)
export const PROPERTY_TYPES = {
	apartment: "آپارتمان",
	villa: "ویلایی",
	commercial: "تجاری/اداری",
} as const;

export const DEAL_TYPES = {
	sale: "فروش",
	rent: "رهن و اجاره",
} as const;

export const categoryLabels = {
	"sale-apartment": "فروش آپارتمان",
	"sale-villa": "فروش ویلایی",
	"sale-commercial": "فروش تجاری/اداری",
	"rent-apartment": "اجاره آپارتمان",
	"rent-villa": "اجاره ویلایی",
	"rent-commercial": "اجاره تجاری/اداری",
} as const;

export type Category = keyof typeof categoryLabels;
export type DealType = Property["data"]["deal"]["discriminant"];
export type PropertyType = Property["data"]["propertyType"];
export type PropertyStatus = Property["data"]["status"];

// ۲. توابع دریافت عنوان با اعتبارسنجی
export function getPropertyTypeLabel(type?: string | null): string {
	if (!type) return "";
	return PROPERTY_TYPES[type as keyof typeof PROPERTY_TYPES] ?? type;
}

export function getDealTypeLabel(deal?: string | null): string {
	if (!deal) return "";
	return DEAL_TYPES[deal as keyof typeof DEAL_TYPES] ?? deal;
}

// ۳. استخراج و پارس اسلاگ دسته‌بندی
export function getCategorySlug(property: Property): Category {
	return `${property.data.deal.discriminant}-${property.data.propertyType}` as Category;
}

export function parseCategorySlug(slug: string): {
	dealType: DealType;
	propertyType: PropertyType;
} {
	const [dealType, propertyType] = slug.split("-");
	return {
		dealType: dealType as DealType,
		propertyType: propertyType as PropertyType,
	};
}

// ۴. فرمت‌بندی مبالغ به صورت فارسی، خوانا و با کلمات میلیون/میلیارد
export function formatPrice(
	price: number | null | undefined,
	fallback = "تماس بگیرید",
): string {
	if (price == null || price === 0) return fallback;

	if (price < 1_000_000) {
		return `${formatPersianNumber(price)} تومان`;
	}

	if (price < 1_000_000_000) {
		const millions = price / 1_000_000;
		const formatted = Number.isInteger(millions)
			? millions
			: Number(millions.toFixed(1));
		return `${toPersianDigits(formatted)} میلیون تومان`;
	}

	const billions = price / 1_000_000_000;
	const formatted = Number.isInteger(billions)
		? billions
		: Number(billions.toFixed(2));
	return `${toPersianDigits(formatted)} میلیارد تومان`;
}

// استخراج وضعیت و مقادیر دقیق معامله (با تشخیص خودکار رهن کامل)
export function getDealPriceInfo(property: Property) {
	const { deal } = property.data;

	if (deal.discriminant === "sale") {
		const hasPrice = deal.value.price != null && deal.value.price > 0;
		return {
			type: "sale" as const,
			hasPrice,
			price: hasPrice ? deal.value.price : undefined,
			isFullMortgage: false,
			hasDeposit: false,
			hasMonthlyRent: false,
			deposit: undefined,
			monthlyRent: undefined,
		};
	}

	const hasDeposit = deal.value.deposit != null && deal.value.deposit > 0;
	const hasMonthlyRent =
		deal.value.monthlyRent != null && deal.value.monthlyRent > 0;
	const isFullMortgage = hasDeposit && deal.value.monthlyRent === 0;

	return {
		type: "rent" as const,
		hasPrice: hasDeposit || hasMonthlyRent,
		price: undefined,
		isFullMortgage,
		hasDeposit,
		hasMonthlyRent,
		deposit: hasDeposit ? deal.value.deposit : undefined,
		monthlyRent: hasMonthlyRent ? deal.value.monthlyRent : undefined,
	};
}

// فرمت قیمت کارت‌ها (با پشتیبانی از رهن کامل وقتی monthlyRent برابر 0 باشد)
export function formatCardPrice(
	property: Property,
	fallback = "تماس‌بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice
			? `${formatPersianNumber(info.price)} تومان`
			: fallback;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianNumber(info.deposit)} تومان`;
	}

	if (info.hasDeposit || info.hasMonthlyRent) {
		const depositText = info.hasDeposit
			? `${formatPersianNumber(info.deposit)} تومان`
			: fallback;
		const rentText = info.hasMonthlyRent
			? `${formatPersianNumber(info.monthlyRent)} تومان`
			: fallback;
		return `${depositText} / ${rentText}`;
	}

	return fallback;
}

// فرمت متنی دقیق به تومان (مناسب SEO، اشتراک‌گذاری و پیام آماده)
export function formatExactDealPrice(
	property: Property,
	fallback = "تماس بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice
			? `قیمت: ${formatPersianPrice(info.price)} تومان`
			: `قیمت: ${fallback}`;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianPrice(info.deposit)} تومان`;
	}

	const parts: string[] = [];
	if (info.hasDeposit)
		parts.push(`رهن: ${formatPersianPrice(info.deposit)} تومان`);
	if (info.hasMonthlyRent)
		parts.push(`اجاره: ${formatPersianPrice(info.monthlyRent)} تومان`);

	return parts.length > 0 ? parts.join(" | ") : fallback;
}

// ۵. فرمت‌بندی هوشمند قیمت برای انواع معامله (فروش یا رهن و اجاره)
export function formatRentPrice(
	property: Property,
	fallback = "تماس بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "rent") {
		if (info.isFullMortgage) {
			return `رهن کامل: ${formatPrice(info.deposit, fallback)}`;
		}

		const parts: string[] = [];
		if (info.hasDeposit)
			parts.push(`ودیعه: ${formatPrice(info.deposit, fallback)}`);
		if (info.hasMonthlyRent)
			parts.push(`اجاره: ${formatPrice(info.monthlyRent, fallback)}`);

		return parts.length > 0 ? parts.join(" | ") : fallback;
	}

	return info.hasPrice ? formatPrice(info.price, fallback) : fallback;
}

// ۶. آدرس اختصاصی ملک با هماهنگی Astro 5 Content Collections
export function getPropertyUrl(property: Property): string {
	return `/properties/${property.id}`;
}

// ۷. بررسی وضعیت فعال و موجود بودن ملک
export function isPublished(property: Property): boolean {
	return property.data.status === "موجود";
}

// ۸. ساخت خودکار خلاصه مشخصات با مدیریت فیلدهای خالی
export function generateDescription(property: Property): string {
	const data = property.data;
	const dealLabel = getDealTypeLabel(data.deal.discriminant);
	const propLabel = getPropertyTypeLabel(data.propertyType);
	const location = [data.region.province, data.region.city]
		.filter(Boolean)
		.join("، ");

	const parts = [
		`${dealLabel} ${propLabel} در ${location}`,
		data.district ? `منطقه ${toPersianDigits(data.district)}` : null,
		data.area ? `${toPersianDigits(data.area)} متر` : null,
		data.builtArea ? `${toPersianDigits(data.builtArea)} متر زیربنا` : null,
		data.rooms ? `${toPersianDigits(data.rooms)} اتاق` : null,
		data.yearBuilt ? `ساخت ${toPersianDigits(data.yearBuilt)}` : null,
		formatRentPrice(property),
	].filter(Boolean);

	return `${parts.join("، ")}.`;
}

// ۹. استخراج امن مختصات جغرافیایی ملک
export function getPropertyCoordinates(data: Property["data"]) {
	if (
		data.coordinates &&
		typeof data.coordinates.lat === "number" &&
		typeof data.coordinates.lng === "number"
	) {
		return {
			lat: data.coordinates.lat,
			lng: data.coordinates.lng,
			hasValidCoordinates: true,
		};
	}
	if (typeof data.latitude === "number" && typeof data.longitude === "number") {
		return {
			lat: data.latitude,
			lng: data.longitude,
			hasValidCoordinates: true,
		};
	}
	return { lat: null, lng: null, hasValidCoordinates: false };
}

// ! نرمال‌سازی آدرس پیام‌رسان
export function formatMessengerUrl(
	platform: "telegram" | "bale" | "whatsapp",
	rawVal?: string | null,
	starterMessage = "",
): string | null {
	if (!rawVal || !rawVal.trim()) return null;
	const clean = rawVal.trim();

	let baseUrl = clean;
	if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
		const cleanId = clean.replace(/^@/, "");
		if (platform === "telegram") baseUrl = `https://t.me/${cleanId}`;
		if (platform === "bale") baseUrl = `https://ble.ir/${cleanId}`;
		if (platform === "whatsapp") {
			const num = cleanId.replace(/[^0-9]/g, "");
			const formattedNum = num.startsWith("0") ? `98${num.slice(1)}` : num;
			baseUrl = `https://wa.me/${formattedNum}`;
		}
	}

	const cleanBase = baseUrl.split("?")[0];
	return starterMessage
		? `${cleanBase}?text=${encodeURIComponent(starterMessage)}`
		: cleanBase;
}

// ۱۰. استخراج اطلاعات مشاور اختصاصی یا پیش‌فرض سایت
export function resolvePropertyAgent(
	agentId: string | undefined,
	agentsList: any[] | undefined,
	defaultSiteTitle?: string,
	socialDefaults?: { telegram?: string; bale?: string; whatsapp?: string },
) {
	const selectedAgent =
		agentId && agentId !== "default"
			? agentsList?.find((a: any) => a.id === agentId)
			: null;

	// ! بررسی اینکه آیا برای این ملک مشاور اختصاصی ثبت شده است یا خیر
	const agentData: any = selectedAgent || {};
	const hasCustomAgent = Boolean(
		agentData.name?.trim() ||
		agentData.phone?.trim() ||
		agentData.telegram?.trim() ||
		agentData.bale?.trim() ||
		agentData.whatsapp?.trim(),
	);

	// ! نام نمایشی (نام مشاور اختصاصی یا عنوان پیش‌فرض سایت)
	const displayName = hasCustomAgent
		? agentData.name?.trim() || defaultSiteTitle
		: defaultSiteTitle;

	// ! دریافت شماره تماس مستقیم مشاور (فقط در صورت وجود)
	const agentPhone: string | null = agentData.phone?.trim() || null;
	const cleanAgentPhone = agentPhone ? agentPhone.replace(/\s+/g, "") : null;

	// ! تفکیک منابع: اگر مشاور اختصاصی دارد، فقط از داده‌های خودش بخواند و در صورت خالی بودن دکمه ساخته نشود
	const rawTelegram = hasCustomAgent
		? agentData.telegram
		: socialDefaults?.telegram;
	const rawBale = hasCustomAgent ? agentData.bale : socialDefaults?.bale;
	const rawWhatsapp = hasCustomAgent
		? agentData.whatsapp
		: socialDefaults?.whatsapp;

	return {
		agentData,
		hasCustomAgent,
		displayName,
		agentPhone,
		cleanAgentPhone,
		rawTelegram,
		rawBale,
		rawWhatsapp,
	};
}

// ۱۱. ساخت متادیتای SEO و متن اشتراک‌گذاری و پیام آماده
export function buildPropertyTexts(property: Property, fullUrl: string) {
	const { data } = property;
	const propertyTypeLabel = getPropertyTypeLabel(data.propertyType);
	const dealTypeLabel = getDealTypeLabel(data.deal.discriminant);

	const hasArea = data.area !== null && data.area !== undefined;
	const hasBuiltArea = data.builtArea !== null && data.builtArea !== undefined;
	const hasRooms = data.rooms !== null && data.rooms !== undefined;
	const hasFloor = data.floor !== null && data.floor !== undefined;
	const hasYearBuilt = data.yearBuilt !== null && data.yearBuilt !== undefined;

	const features: string[] = [];
	if (data.hasParking) features.push("پارکینگ");
	if (data.hasElevator) features.push("آسانسور");
	if (data.hasStorage) features.push("انباری");
	if (data.hasBalcony) features.push("بالکن");
	const featuresText =
		features.length > 0 ? `دارای ${features.join("، ")}` : "";

	const locationText = [
		data.region.province,
		data.region.city,
		data.district ? `منطقه ${toPersianDigits(data.district)}` : null,
		data.neighborhood || null,
	]
		.filter(Boolean)
		.join("، ");

	const floorText = hasFloor
		? `طبقه ${data.floor === 0 ? "همکف" : toPersianDigits(data.floor)}${data.totalFloors ? ` از ${toPersianDigits(data.totalFloors)}` : ""}`
		: "";

	const yearText = hasYearBuilt
		? `ساخت ${toPersianDigits(data.yearBuilt)}`
		: "";
	const priceDetail = formatExactDealPrice(property);

	const areaDesc = [
		hasArea ? `${toPersianDigits(data.area)} متری` : null,
		hasBuiltArea ? `${toPersianDigits(data.builtArea)} متر زیربنا` : null,
	]
		.filter(Boolean)
		.join(" با ");

	const autoDescription = [
		`${dealTypeLabel} ${propertyTypeLabel}${areaDesc ? ` ${areaDesc}` : ""}${hasRooms ? `، ${toPersianDigits(data.rooms)} اتاق` : ""}`.trim(),
		`در ${locationText}`,
		floorText || null,
		yearText || null,
		featuresText || null,
		priceDetail,
	]
		.filter(Boolean)
		.join(" - ");

	const description =
		autoDescription.length > 160
			? `${autoDescription.slice(0, 157)}...`
			: autoDescription;

	const shareSpecs = [floorText, yearText ? `سال ${yearText}` : ""].filter(
		Boolean,
	);
	const shareAreaParts = [
		hasArea ? `متراژ: ${toPersianDigits(data.area)} متر` : null,
		hasBuiltArea ? `زیربنا: ${toPersianDigits(data.builtArea)} متر` : null,
		hasRooms ? `${toPersianDigits(data.rooms)} اتاق` : null,
	].filter(Boolean);

	const shareText = [
		`🏡 ${dealTypeLabel} ${propertyTypeLabel}: ${data.title}`,
		`📍 موقعیت: ${locationText}`,
		shareAreaParts.length > 0 ? `📐 ${shareAreaParts.join(" | ")}` : null,
		shareSpecs.length > 0 ? `🏢 مشخصات: ${shareSpecs.join(" | ")}` : null,
		features.length > 0 ? `✨ امکانات: ${features.join("، ")}` : null,
		data.additionalFeatures?.documentStatus
			? `📄 وضعیت سند: ${data.additionalFeatures.documentStatus}`
			: null,
		`💰 ${priceDetail}`,
		data.status !== "موجود" ? `📌 وضعیت: ${data.status}` : null,
		`🔑 کد ملک: ${property.id}`,
		`\n🔗 جزئیات بیشتر و تصاویر:\n${fullUrl}`,
	]
		.filter(Boolean)
		.join("\n");

	const starterMessage = `سلام، در رابطه با این ملک پیام می‌دهم:
کد آگهی: ${property.id}
عنوان: ${data.title}
${priceDetail}
لینک آگهی: ${fullUrl}`;

	return {
		propertyTypeLabel,
		dealTypeLabel,
		description,
		shareText,
		starterMessage,
		specsFlags: { hasArea, hasBuiltArea, hasRooms, hasFloor, hasYearBuilt },
	};
}
```

---

## توابع تبدیل و فرمت‌بندی اعداد (`src/utils/numbers.ts`)

```ts
/**
 * توابع کمکی برای تبدیل و فرمت‌بندی اعداد به ارقام فارسی و انگلیسی
 */

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/**
 * تبدیل تمامی ارقام انگلیسی و عربی یک متن یا عدد به ارقام فارسی
 */
export function toPersianDigits(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[0-9]/g, (char) => PERSIAN_DIGITS[Number(char)] ?? char)
		.replace(
			/[٠-٩]/g,
			(char) => PERSIAN_DIGITS[ARABIC_DIGITS.indexOf(char)] ?? char,
		);
}

/**
 * تبدیل کلیه ارقام فارسی و عربی به ارقام انگلیسی (مناسب محاسبات و ذخیره‌سازی)
 */
export function toEnglishDigits(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[۰-۹]/g, (char) => PERSIAN_DIGITS.indexOf(char).toString())
		.replace(/[٠-٩]/g, (char) => ARABIC_DIGITS.indexOf(char).toString());
}

/**
 * فرمت‌بندی اعداد با جداکننده ۳ رقمی و تبدیل به ارقام فارسی
 */
export function formatPersianNumber(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	const cleanStr = toEnglishDigits(value).replace(/[^\d.-]/g, "");
	if (!cleanStr) return "";
	const num = Number(cleanStr);
	if (isNaN(num)) return "";
	return new Intl.NumberFormat("fa-IR").format(num);
}

/**
 * فرمت‌بندی مبلغ به تومان با ارقام فارسی
 */
export function formatPersianPrice(
	value: number | string | null | undefined,
	fallback = "توافقی",
): string {
	if (value === null || value === undefined || value === 0 || value === "0")
		return fallback;
	return formatPersianNumber(value);
}
```

---

## توابع مدیریت هشدارها (`src/utils/alert.ts`)

```ts
import Swal from "sweetalert2";

// 1. تنظیمات پاپ‌آپ پیش‌فرض (Modal)
export const Modal = Swal.mixin({
	customClass: {
		popup: "swal2-custom-popup",
	},
	reverseButtons: true,
	showClass: {
		popup: "animate__animated animate__fadeInDown animate__faster",
	},
	hideClass: {
		popup: "animate__animated animate__fadeOutUp animate__faster",
	},
});

// 2. تنظیمات نوتیفیکیشن‌های کوچک (Toast)
export const Toast = Swal.mixin({
	toast: true,
	position: "top",
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: (toast) => {
		toast.onmouseenter = Swal.stopTimer;
		toast.onmouseleave = Swal.resumeTimer;
	},
});

// 3. صدور خود Swal برای مواقعی که نیاز به کاستومایز کامل دارید
export default Swal;
```

---

## `src/data/property.ts`

```ts
// src/data/property.ts
import { type CollectionEntry, getCollection } from "astro:content";

/**
 * گرفتن تمام آگهی‌های معتبر و فعال
 * املاک «فروخته‌شده» و «اجاره‌رفته» تحت هیچ شرایطی در فرانت لود نمی‌شوند
 */
export async function getAllProperties(): Promise<
	CollectionEntry<"properties">[]
> {
	return await getCollection("properties", ({ data }) => {
		return data.status === "موجود";
	});
}

/** مرتب‌سازی بر اساس تاریخ (جدیدترین‌ها) */
export function sortPropertiesByDate(
	properties: CollectionEntry<"properties">[],
) {
	return properties.sort(
		(a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime(),
	);
}

/** استخراج تمام ترکیب‌های یکتای (استان/شهر/نوع‌معامله/نوع‌ملک) برای ساخت صفحات استاتیک */
export function getUniquePropertyPaths(
	properties: CollectionEntry<"properties">[],
) {
	const paths = new Set<string>();

	properties.forEach((prop) => {
		const { region, deal, propertyType } = prop.data;
		// ساخت یک کلید یکتا برای جلوگیری از مسیرهای تکراری
		paths.add(
			`${region.province}|${region.city}|${deal.discriminant}|${propertyType}`,
		);
	});

	return Array.from(paths).map((path) => {
		const [province, city, discriminant, propertyType] = path.split("|");
		return {
			province: province as string,
			city: city as string,
			discriminant: discriminant as string,
			propertyType: propertyType as string,
		};
	});
}
```

---

## کامپوننت آماده دکمه (`src/components/ui/Button.astro`)

```astro
---
import { Icon } from "astro-icon/components";
import { cn } from "../../utils/cn";

interface Props {
	href?: string;
	variant?: "primary" | "secondary";
	class?: string;
	icon?: string;
	type?: "button" | "submit" | "reset";
	[x: string]: any; // برای پشتیبانی از سایر اتریبیوت‌ها مثل target="_blank"
}

const {
	href,
	variant = "primary",
	class: className = "",
	icon,
	type = "button",
	...rest
} = Astro.props;

// استایل‌های مشترک بین هر دو دکمه (بهینه‌سازی شده برای موبایل با ابعاد و پدینگ کمتر)
const baseStyles =
	"inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-4 py-2 sm:px-6 sm:py-2.5 md:px-8 md:py-3 text-xs sm:text-sm md:text-base font-semibold sm:font-bold whitespace-nowrap shadow-md transition-all hover:shadow-lg active:scale-95 w-fit self-center sm:self-auto sm:w-auto";

// استایل‌های اختصاصی هر نوع
const variants = {
	primary: "bg-accent hover:bg-accent/90 text-bg",
	secondary: "bg-background text-accent-2 hover:bg-brand-secondary/90",
};

// ترکیب ایمن کلاس‌ها با پشتیبانی از بازنویسی کلاس‌های ورودی
const combinedClasses = cn(baseStyles, variants[variant], className);

// استایل درون‌خطی که برای دکمه ثانویه در نظر گرفته بودید
const inlineStyle =
	variant === "secondary"
		? "background-color: var(--color-global-bg) !important;"
		: "";
---

{
	href ? (
		<a href={href} class={combinedClasses} style={inlineStyle} {...rest}>
			{icon && <Icon name={icon} class="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />}
			<slot />
		</a>
	) : (
		<button type={type} class={combinedClasses} style={inlineStyle} {...rest}>
			{icon && <Icon name={icon} class="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />}
			<slot />
		</button>
	)
}
```

<!-- AIC_CONTEXT_START -->
## ساختار پروژه

```text
.
  AGENTS.code.md
  AGENTS.common.md
  AGENTS.md
  astro.config.ts
  biome.json
  content/
    properties/
      052xaarn7/
        0.jpg
        index.md
        placeholder.png
      08q5ht5/
        0.jpeg
        index.md
      09bomzrz0/
        0.jpeg
        index.md
        placeholder.png
      0fmkio51k/
        0.jpg
        index.md
        placeholder.png
      0h54okdnd/
        0.jpg
        index.md
        placeholder.png
      0n2oh4gap/
        0.jpeg
        index.md
        placeholder.png
      0osbetqb6/
        0.jpeg
        index.md
        placeholder.png
      0qz3podrj/
        0.jpeg
        index.md
        placeholder.png
      0ti5ypxr1/
        0.jpeg
        index.md
        placeholder.png
      0v2h4f5bt/
        0.jpeg
        index.md
        placeholder.png
      10h6srj5/
        0.jpg
        index.md
      10ueis3/
        0.webp
        index.md
      11b51pt/
        0.jpeg
        index.md
      13s6jfzo/
        0.jpg
        index.md
      14fxaxx4/
        0.jpg
        index.md
      1ckcig6jn/
        0.jpg
        index.md
        placeholder.png
      1hfpqgjnb/
        0.jpg
        index.md
        placeholder.png
      1hn8utg/
        0.jpg
        index.md
      1hz1iq7/
        0.jpg
        index.md
      1jlcl4u0s/
        0.jpeg
        index.md
      1m0xbtv/
        0.jpeg
        index.md
      1ngtwq36n/
        0.jpeg
        index.md
      1olc21f/
        0.jpeg
        index.md
      1orjlfyj/
        0.jpeg
        index.md
      1otybka/
        0.jpeg
        index.md
      ...
      zfdukrpw8/
        0.jpeg
        index.md
      zg0ahf5v/
        0.jpeg
        index.md
      zg4h1bit/
        0.jpeg
        index.md
      zgagtkc/
        0.jpeg
        index.md
      zgbc9hhv0/
        0.jpeg
        index.md
      zgrlu8l1/
        0.jpg
        index.md
      zi23lvc/
        0.jpg
        index.md
      zifb7r8aq/
        0.jpg
        index.md
      zj3jijk7/
        0.jpg
        index.md
      zk4ct12up/
        0.jpeg
        index.md
        placeholder.png
      zl1paffb7/
        0.jpeg
        index.md
      zlpnmuv/
        0.jpeg
        index.md
      zm3mx3n7/
        0.jpeg
        index.md
      zmyrzy11k/
        0.jpeg
        index.md
      zno4leagl/
        0.jpeg
        index.md
      zojnq2ig3/
        0.jpeg
        index.md
        placeholder.png
      zq1d3mx/
        0.jpeg
        index.md
      zr4l5itwi/
        0.jpeg
        index.md
      zrueszp4/
        0.jpeg
        index.md
      zsjyasw3/
        0.jpeg
        index.md
      ztq0gmt/
        0.jpeg
        index.md
      zuooiu58m/
        0.jpeg
        index.md
        placeholder.png
      zwkchop/
        0.jpeg
        index.md
      zxyhjn8/
        0.jpeg
        index.md
      zztniklq/
        0.jpg
        1.jpg
        2.jpg
        3.jpg
        index.md
  data/
    agents.json
    images/
      hero/
        h.jpg
        Screenshot_20260927_120049.C8tK8L_P.png
      logo/
        logo.svg
        Screenshot_20261018_204025.png
    info.json
    pages/
      about.mdx
      faq.json
      info/
  keystatic.config.ts
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  public/
    admin/
      config.yml
      index.html
    cities.json
    fonts/
      vazirmatn/
        Vazirmatn-Black.woff2
        Vazirmatn-Bold.woff2
        Vazirmatn-Light.woff2
        Vazirmatn-Medium.woff2
        Vazirmatn-Regular.woff2
    kc.png
    og-image.jpg
  scripts/
    apply-Config.js
    archive/
      assign-random-images.mjs
      create-properties.js
      fix-amenities.mjs
      migrate-agents.mjs
      move-property-images.mjs
  src/
    components/
      AlpinePropertyCard.astro
      BaseHead.astro
      explore.astro
      FeaturedProperties.astro
      FormattedDate.astro
      LatestProperties.astro
      layout/
        Footer.astro
        Header.astro
      Paginator.astro
      PropertiesSection.astro
      property/
        PropertyFeatures.astro
        PropertyGallery.astro
        PropertyMap.astro
        PropertySidebar.astro
      PropertyCard.astro
      PropertyPagefind.astro
      SearchButton.astro
      SearchLogic.astro
      SkipLink.astro
      Slider.astro
      SocialList.astro
      TestAlert.astro
      TestWizardAlert.astro
      ThemeProvider.astro
      ThemeToggle.astro
      ToTopButton.astro
      ui/
        Button.astro
        CountUp.astro
        JalaliDatePick.astro
        SplitForm.astro
        TestForm.astro
    content.config.ts
    data/
      cities.json
      property.ts
      settings.ts
    env.d.ts
    i18n/
      en.ts
      fa.ts
      index.ts
      types.ts
    icons/
      bale.svg
      eitaa.svg
    layouts/
      Base.astro
      PropertyDetails.astro
    pages/
      404.astro
      about.astro
      explore.astro
      faq.astro
      featured.astro
      index.astro
      latest.astro
      properties/
        index.astro
        [...slug].astro
      [province]/
        c/
          [city]/
            [discriminant]/
              [propertyType]/
                index.astro
    plugins/
      admonitions.ts
      alpine.ts
      github-cards.ts
      satteri.ts
    site.config.ts
    styles/
      blocks/
        hero.css
        search.css
      colorpalette.css
      components/
        admonition.css
        github-card.css
        jalalidatepicker.css
        sweetalert.css
      fonts.css
      global.css
      template.css
      typography.css
    types.ts
    utils/
      alert.ts
      cn.ts
      countUp.ts
      date.ts
      district.ts
      domElement.ts
      maps.ts
      neighborhood.ts
      numbers.ts
      pagefind.ts
      propertySort.ts
      property.ts
      remark.ts
      siteAssets.ts
      webmentions.ts
  tailwind.config.ts
  TODO.md
  tsconfig.json
```

## تنظیمات و وابستگی‌ها (`package.json`)

```json
{
	"name": "astro-mxc-property",
	"type": "module",
	"version": "1.0.0",
	"private": true,
	"scripts": {
		"postinstall": "npm rebuild sharp --force",
		"dev": "astro dev",
		"start": "astro dev",
		"build": "astro build",
		"postbuild": "node scripts/apply-Config.js && pagefind --site dist --glob \"properties/*/*.html\"",
		"preview": "astro preview",
		"check": "astro check && biome check",
		"lint": "biome check --write",
		"format": "prettier -w . --cache"
	},
	"dependencies": {
		"@alpinejs/collapse": "^3.16.3",
		"@alpinejs/intersect": "^3.16.3",
		"@astrojs/alpinejs": "^1.0.0",
		"@astrojs/markdoc": "^2.0.9",
		"@astrojs/markdown-satteri": "^0.3.8",
		"@astrojs/mdx": "7.0.8",
		"@astrojs/react": "^6.0.5",
		"@astrojs/rss": "4.0.19",
		"@astrojs/sitemap": "3.7.3",
		"@keystatic/astro": "^6.0.0",
		"@keystatic/core": "^0.6.9",
		"@majidh1/jalalidatepicker": "^1.0.0",
		"@pagefind/component-ui": "^1.5.2",
		"@tailwindcss/vite": "4.3.2",
		"@types/alpinejs": "^3.13.11",
		"@types/react": "^19.2.18",
		"@types/react-dom": "^19.2.7",
		"alpinejs": "^3.16.3",
		"animate.css": "^4.1.1",
		"astro": "7.2.6",
		"astro-expressive-code": "^0.44.0",
		"astro-icon": "^1.1.5",
		"astro-robots-txt": "^1.0.0",
		"astro-webmanifest": "^1.0.0",
		"clsx": "^2.1.1",
		"countup.js": "^2.10.1",
		"cssnano": "^8.0.2",
		"glightbox": "^3.3.1",
		"hastscript": "^9.0.0",
		"mdast-util-directive": "^3.0.0",
		"mdast-util-to-markdown": "^2.1.2",
		"mdast-util-to-string": "^4.0.0",
		"react": "^19.2.8",
		"react-dom": "^19.2.8",
		"satteri": "^0.10.5",
		"sharp": "^0.34.5",
		"sweetalert2": "^11.26.25",
		"swiper": "^14.2.0",
		"tailwind-merge": "^3.6.0",
		"tailwindcss": "^4.3.2"
	},
	"devDependencies": {
		"@astrojs/check": "^0.9.10",
		"@biomejs/biome": "^2.5.1",
		"@iconify-json/mdi": "^1.2.2",
		"@pagefind/default-ui": "^1.5.2",
		"@tailwindcss/typography": "^0.5.20",
		"@types/alpinejs__collapse": "^3.13.4",
		"@types/alpinejs__intersect": "^3.13.4",
		"@types/hast": "^3.0.4",
		"@types/mdast": "^4.0.4",
		"@types/node": "^26.0.1",
		"autoprefixer": "^10.5.2",
		"decap-server": "^3.11.6",
		"pagefind": "^1.5.2",
		"prettier": "^3.9.4",
		"prettier-plugin-astro": "0.14.1",
		"prettier-plugin-tailwindcss": "^0.8.0",
		"reading-time": "^1.5.0",
		"typescript": "^6.0.3"
	},
	"overrides": {
		"sharp": "^0.34.5"
	}
}
```
<!-- AIC_CONTEXT_END -->

## اصول توسعه

- در طراحی و پیاده‌سازی رابط کاربری (UI)، اگر داده‌ای برای بخشی وجود نداشت، کامپوننت مربوط به آن داده نباید اصلاً نمایش داده شود.
- صفحات باید در ساختار زیر قرار بگیرند:

```astro
<PageLayout meta={meta}>
	<div class="flex w-full flex-col items-center justify-center text-center">
		<section
			class="group relative h-[500px] w-full overflow-hidden shadow-2xl md:h-[650px]"
		>
		</section>
	</div></PageLayout
>
```

- در صورت نیاز از utils های آماده پروژه (`src/utils/property.ts`، `src/utils/numbers.ts`، `src/utils/alert.ts`، `src/utils/pagefind.ts`، `src/utils/propertySort.ts`، `src/utils/district.ts`، `src/utils/neighborhood.ts`) import و استفاده کن.
- در تولید کد UI از کامپوننت‌های آماده موجود در خود پروژه (مثل `src/components/ui/Button.astro` و کامپوننت‌های `src/components/property/*`) استفاده کن. اگر فایلی را نداشتی بگو تا برایت ارسال شود.
- اگر پاسخی می‌دهی کل فایل را بازنویسی کن و بفرست.

---

<!-- AIC_COMMON_START -->
## Important Overall Development Notes

- At the end of your message, also write the commit text in English.
- If you think the code you are writing will also be used in other parts of the project, put it in a separate file.
- Comments that start with `!` must never be removed under any circumstances.
- When giving a response, rewrite and send the entire file.
- If you think there is a better approach than what I am asking for, definitely tell me so we can implement that approach.
- For implementing the commands I give, always propose the best-practice approach for how it should be done and implement it. I give you the general idea and you implement it in the best possible way.
<!-- AIC_COMMON_END -->
