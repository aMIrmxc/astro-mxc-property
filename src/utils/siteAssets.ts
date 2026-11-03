import type { ImageMetadata } from "astro";
import infoData from "@/../data/info.json";

// ! استخراج و بارگذاری امن کلیه تصاویر پوشه siteMeta با تمامی فرمت‌های استاندارد
const siteMetaFiles = import.meta.glob<{ default: ImageMetadata }>(
	[
		"/data/images/logo/*.{svg,webp,png,jpg,jpeg,avif,gif}",
		"/data/images/hero/*.{svg,webp,png,jpg,jpeg,avif,gif}",
		"/src/assets/siteMeta/*.{svg,webp,png,jpg,jpeg,avif,gif}",
	],
	{ eager: true }
);

// استخراج نام فایل از مسیر (حذف مسیرهای اضافی مثل /data/images/... یا /src/...)
const getFilename = (path?: string | null) => path?.split("/").pop()?.trim().toLowerCase();

// حذف پسوند برای جستجوی هوشمند در صورت تغییر فرمت فایل توسط کاربر
const getBaseName = (filename?: string | null) => (filename ? filename.replace(/\.[^/.]+$/, "") : "");

// نرمال‌سازی مسیر و اطمینان از وجود اسلش اول
const normalizePath = (path?: string | null) => {
	if (!path) return "";
	const trimmed = path.trim().toLowerCase();
	return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
};

/**
 * دریافت تصویر هیرو با اولویت مسیر جدید (/data/images/hero)، نام فایل و فال‌بک
 */
export function getHeroImage(): ImageMetadata | null {
	const configuredHero = infoData?.siteMeta?.heroImage;
	const keys = Object.keys(siteMetaFiles);

	if (keys.length === 0) return null;

	if (configuredHero) {
		const normalizedConfigPath = normalizePath(configuredHero);

		// ۱. تطابق مستقیم و دقیق بر اساس مسیر کامل ثبت‌شده (مثلاً /data/images/hero/banner.jpg)
		const exactPathMatch = keys.find((path) => path.toLowerCase() === normalizedConfigPath);
		if (exactPathMatch) return siteMetaFiles[exactPathMatch].default;

		// ۲. جستجو بر اساس نام فایل
		const filename = getFilename(configuredHero);
		if (filename) {
			const exactNameMatch = keys.find((path) => getFilename(path) === filename);
			if (exactNameMatch) return siteMetaFiles[exactNameMatch].default;

			// ۳. در صورت تغییر فرمت (مثلاً jpg به webp)، فایل با نام مشابه را پیدا می‌کند
			const baseName = getBaseName(filename);
			const baseMatch = keys.find((path) => {
				const currentBase = getBaseName(getFilename(path));
				return (path.includes("/hero/") || path.includes("/siteMeta/")) && currentBase === baseName;
			});
			if (baseMatch) return siteMetaFiles[baseMatch].default;
		}
	}

	// ۴. فال‌بک: اولین تصویر موجود در پوشه اختصاصی hero
	const folderHero = keys.find((path) => path.includes("/data/images/hero/"));
	if (folderHero) return siteMetaFiles[folderHero].default;

	// ۵. فال‌بک نهایی: هر فایلی که نام آن با hero شروع می‌شود
	const defaultHero = keys.find((path) => getFilename(path)?.startsWith("hero"));
	return defaultHero ? siteMetaFiles[defaultHero].default : null;
}

/**
 * دریافت لوگو با اولویت مسیر جدید (/data/images/logo) و اولویت‌بندی فرمت‌ها: SVG > WEBP > PNG > AVIF > JPG
 */
export function getSiteLogo(): ImageMetadata | null {
	const configuredLogo = infoData?.siteMeta?.logo;
	const keys = Object.keys(siteMetaFiles);

	if (keys.length === 0) return null;

	if (configuredLogo) {
		const normalizedConfigPath = normalizePath(configuredLogo);

		// ۱. تطابق مستقیم و دقیق بر اساس مسیر کامل ثبت‌شده (مثلاً /data/images/logo/logo.svg)
		const exactPathMatch = keys.find((path) => path.toLowerCase() === normalizedConfigPath);
		if (exactPathMatch) return siteMetaFiles[exactPathMatch].default;

		// ۲. جستجو بر اساس نام فایل در مسیرها
		const filename = getFilename(configuredLogo);
		if (filename) {
			const exactNameMatch = keys.find((path) => getFilename(path) === filename);
			if (exactNameMatch) return siteMetaFiles[exactNameMatch].default;
		}
	}

	// ۳. اولویت‌بندی فرمت‌ها در پوشه اختصاصی logo
	const formatPriority = [".svg", ".webp", ".png", ".avif", ".jpg", ".jpeg", ".gif"];
	const logoFolderKeys = keys.filter((path) => path.includes("/data/images/logo/"));

	for (const ext of formatPriority) {
		const match = logoFolderKeys.find((path) => getFilename(path)?.endsWith(ext));
		if (match) return siteMetaFiles[match].default;
	}

	// ۴. اولویت‌بندی در کلیه پوشه‌ها در صورت نبود فایل در پوشه اصلی
	for (const ext of formatPriority) {
		const match = keys.find((path) => {
			const filename = getFilename(path);
			return filename?.startsWith("logo") && filename?.endsWith(ext);
		});
		if (match) return siteMetaFiles[match].default;
	}

	// ۵. فال‌بک نهایی: هر فایلی که در نام یا مسیر آن عبارت logo باشد
	const anyLogo = keys.find((path) => path.toLowerCase().includes("logo"));
	return anyLogo ? siteMetaFiles[anyLogo].default : null;
}

// خروجی مستقیم جهت استفاده آسان و سریع
export const heroImage = getHeroImage();
export const activeLogo = getSiteLogo();

/**
 * تشخیص هوشمند MIME Type برای انواع فرمت‌های تصویر
 */
export function getImageMimeType(image: ImageMetadata | null): string {
	if (!image) return "image/png";

	const format = image.format?.toLowerCase();

	const mimeTypes: Record<string, string> = {
		svg: "image/svg+xml",
		png: "image/png",
		webp: "image/webp",
		avif: "image/avif",
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		gif: "image/gif",
	};

	return mimeTypes[format] || `image/${format}`;
}

// استخراج مستقیم نوع MIME لوگوی فعال
export const logoMimeType = getImageMimeType(activeLogo);