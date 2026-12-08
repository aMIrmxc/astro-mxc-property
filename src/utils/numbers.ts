import { currency, lang, type SiteLang } from "@/data/settings";
import { getTranslations } from "@/i18n";

/**
 * توابع کمکی برای تبدیل و فرمت‌بندی اعداد به ارقام فارسی و انگلیسی
 */

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/**
 * تبدیل تمامی ارقام انگلیسی و عربی یک متن یا عدد به ارقام فارسی
 */
export function toPersianDigits(value: number | string | null | undefined): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[0-9]/g, (char) => PERSIAN_DIGITS[Number(char)] ?? char)
		.replace(/[٠-٩]/g, (char) => PERSIAN_DIGITS[ARABIC_DIGITS.indexOf(char)] ?? char);
}

/**
 * تبدیل کلیه ارقام فارسی و عربی به ارقام انگلیسی (مناسب محاسبات و ذخیره‌سازی)
 */
export function toEnglishDigits(value: number | string | null | undefined): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[۰-۹]/g, (char) => PERSIAN_DIGITS.indexOf(char).toString())
		.replace(/[٠-٩]/g, (char) => ARABIC_DIGITS.indexOf(char).toString());
}

/**
 * تبدیل ارقام بر اساس زبان فعال سایت
 */
export function toLocalDigits(
	value: number | string | null | undefined,
	targetLang: SiteLang = lang,
): string {
	if (value === null || value === undefined || value === "") return "";
	return targetLang === "en" ? toEnglishDigits(value) : toPersianDigits(value);
}

/**
 * فرمت‌بندی اعداد با جداکننده ۳ رقمی و تبدیل به ارقام فارسی
 */
export function formatPersianNumber(value: number | string | null | undefined): string {
	if (value === null || value === undefined || value === "") return "";
	const cleanStr = toEnglishDigits(value).replace(/[^\d.-]/g, "");
	if (!cleanStr) return "";
	const num = Number(cleanStr);
	if (Number.isNaN(num)) return "";
	return new Intl.NumberFormat("fa-IR").format(num);
}

/**
 * فرمت‌بندی اعداد با جداکننده ۳ رقمی بر اساس زبان فعال
 */
export function formatLocalNumber(
	value: number | string | null | undefined,
	targetLang: SiteLang = lang,
): string {
	if (value === null || value === undefined || value === "") return "";
	const cleanStr = toEnglishDigits(value).replace(/[^\d.-]/g, "");
	if (!cleanStr) return "";
	const num = Number(cleanStr);
	if (Number.isNaN(num)) return "";
	return new Intl.NumberFormat(targetLang === "en" ? "en-US" : "fa-IR").format(num);
}

/**
 * فرمت‌بندی مبلغ به تومان با ارقام فارسی
 */
export function formatPersianPrice(
	value: number | string | null | undefined,
	fallback = "تماس‌بگیرید",
): string {
	if (value === null || value === undefined || value === 0 || value === "0") return fallback;
	return formatPersianNumber(value);
}

/**
 * فرمت‌بندی مبلغ عددی بر اساس زبان فعال
 */
export function formatLocalPrice(
	value: number | string | null | undefined,
	fallback?: string,
	targetLang: SiteLang = lang,
): string {
	const resolvedFallback = fallback ?? getTranslations(targetLang).common.contactForPrice;
	if (value === null || value === undefined || value === 0 || value === "0") {
		return resolvedFallback;
	}
	return formatLocalNumber(value, targetLang);
}

const parseAmount = (value: number | string | null | undefined): number | null => {
	if (value === null || value === undefined || value === "") return null;
	const cleanStr = toEnglishDigits(value).replace(/[^\d.-]/g, "");
	if (!cleanStr) return null;
	const num = Number(cleanStr);
	if (Number.isNaN(num) || num === 0) return null;
	return num;
};

const trimDecimal = (num: number): number => Number(num.toFixed(2));

/**
 * نمایش فشرده عدد همراه با واحد (میلیون/میلیارد) بر اساس زبان فعال
 */
export function formatCompactNumber(
	value: number | string | null | undefined,
	targetLang: SiteLang = lang,
): string {
	const num = parseAmount(value);
	if (num === null) return "";

	const units = getTranslations(targetLang).units;

	if (targetLang === "en") {
		return new Intl.NumberFormat("en-US", {
			notation: "compact",
			maximumFractionDigits: 2,
		}).format(num);
	}

	if (num < 1_000_000) return formatLocalNumber(num, targetLang);
	if (num < 1_000_000_000) {
		return `${toLocalDigits(trimDecimal(num / 1_000_000), targetLang)} ${units.million}`;
	}
	return `${toLocalDigits(trimDecimal(num / 1_000_000_000), targetLang)} ${units.billion}`;
}

/**
 * نمایش فشرده مبلغ همراه با واحد پول تنظیم‌شده در src/site.config.ts
 */
export function formatCompactPrice(
	value: number | string | null | undefined,
	fallback?: string,
	targetLang: SiteLang = lang,
): string {
	const resolvedFallback = fallback ?? getTranslations(targetLang).common.contactForPrice;
	const num = parseAmount(value);
	if (num === null) return resolvedFallback;

	const formatted = formatCompactNumber(num, targetLang);
	const currencyLabel = currency || getTranslations(targetLang).common.currency;

	if (formatted === formatLocalNumber(num, targetLang)) {
		return `${formatted} ${currencyLabel}`.trim();
	}

	if (targetLang === "en" && /^[$€£¥]$/.test(currencyLabel)) {
		return `${currencyLabel}${formatted}`;
	}

	return `${formatted} ${currencyLabel}`.trim();
}

/**
 * نمایش کامل مبلغ همراه با واحد پول تنظیم‌شده در src/site.config.ts
 */
export function formatExactPrice(
	value: number | string | null | undefined,
	fallback?: string,
	targetLang: SiteLang = lang,
): string {
	const resolvedFallback = fallback ?? getTranslations(targetLang).common.contactForPrice;
	const num = parseAmount(value);
	if (num === null) return resolvedFallback;

	const formatted = formatLocalNumber(num, targetLang);
	const currencyLabel = currency || getTranslations(targetLang).common.currency;

	if (targetLang === "en" && /^[$€£¥]$/.test(currencyLabel)) {
		return `${currencyLabel}${formatted}`;
	}

	return `${formatted} ${currencyLabel}`.trim();
}
