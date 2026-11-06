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
 * فرمت‌بندی اعداد با جداکننده ۳ رقمی و تبدیل به ارقام فارسی
 */
export function formatPersianNumber(value: number | string | null | undefined): string {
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
	fallback = "تماس‌بگیرید",
): string {
	if (value === null || value === undefined || value === 0 || value === "0") return fallback;
	return formatPersianNumber(value);
}