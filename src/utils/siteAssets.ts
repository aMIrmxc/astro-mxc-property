import type { ImageMetadata } from "astro";
import infoData from "@/../data/info.json";

// ! استخراج و بارگذاری امن کلیه تصاویر پوشه siteMeta با تمامی فرمت‌های استاندارد
const siteMetaFiles = import.meta.glob<{ default: ImageMetadata }>(
	"/src/assets/siteMeta/*.{svg,webp,png,jpg,jpeg,avif,gif}",
	{ eager: true }
);

// استخراج نام فایل از مسیر (حذف مسیرهای اضافی مثل @/assets/... یا /src/...)
const getFilename = (path?: string | null) => path?.split("/").pop()?.trim().toLowerCase();

// حذف پسوند برای جستجوی هوشمند در صورت تغییر فرمت فایل توسط کاربر
const getBaseName = (filename?: string | null) => filename ? filename.replace(/\.[^/.]+$/, "") : "";

/**
 * دریافت تصویر هیرو با پشتیبانی از انواع فرمت‌ها و فال‌بک نام فایل
 */
export function getHeroImage(): ImageMetadata | null {
	const configuredHero = getFilename(infoData?.siteMeta?.heroImage);
	const keys = Object.keys(siteMetaFiles);

	if (keys.length === 0) return null;

	// ۱. جستجوی دقیق بر اساس نام فایل مشخص شده در تنظیمات
	if (configuredHero) {
		const exactMatch = keys.find((path) => path.toLowerCase().endsWith(`/${configuredHero}`));
		if (exactMatch) return siteMetaFiles[exactMatch].default;

		// ۲. در صورت تغییر فرمت (مثلاً jpg به webp)، فایل با نام مشابه را پیدا می‌کند
		const baseName = getBaseName(configuredHero);
		const baseMatch = keys.find((path) => {
			const currentBase = getBaseName(getFilename(path));
			return currentBase === baseName;
		});
		if (baseMatch) return siteMetaFiles[baseMatch].default;
	}

	// ۳. فال‌بک عمومی: جستجوی هر فایلی که نام آن با hero شروع می‌شود
	const defaultHero = keys.find((path) => getFilename(path)?.startsWith("hero"));
	return defaultHero ? siteMetaFiles[defaultHero].default : null;
}

/**
 * دریافت لوگو با اولویت فرمت‌ها: SVG > WEBP > PNG > AVIF > JPG
 */
export function getSiteLogo(): ImageMetadata | null {
	const configuredLogo = getFilename(infoData?.siteMeta?.logo);
	const keys = Object.keys(siteMetaFiles);

	if (keys.length === 0) return null;

	// ۱. جستجوی دقیق فایل تعریف‌شده در info.json
	if (configuredLogo) {
		const exactMatch = keys.find((path) => path.toLowerCase().endsWith(`/${configuredLogo}`));
		if (exactMatch) return siteMetaFiles[exactMatch].default;
	}

	// ۲. اولویت‌بندی فرمت‌ها در صورت عدم تطابق دقیق
	const formatPriority = [".svg", ".webp", ".png", ".avif", ".jpg", ".jpeg", ".gif"];

	for (const ext of formatPriority) {
		const match = keys.find((path) => {
			const filename = getFilename(path);
			return filename?.startsWith("logo") && filename?.endsWith(ext);
		});
		if (match) return siteMetaFiles[match].default;
	}

	// فال‌بک نهایی: هر فایلی که در نام آن کلمه logo باشد
	const anyLogo = keys.find((path) => getFilename(path)?.includes("logo"));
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