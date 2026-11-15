import type { CollectionEntry } from "astro:content";
import { toPersianDigits, formatPersianNumber } from "./numbers";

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

export function parseCategorySlug(
	slug: string,
): { dealType: DealType; propertyType: PropertyType } {
	const [dealType, propertyType] = slug.split("-");
	return {
		dealType: dealType as DealType,
		propertyType: propertyType as PropertyType,
	};
}

// ۴. فرمت‌بندی مبالغ به صورت فارسی، خوانا و با کلمات میلیون/میلیارد
export function formatPrice(price: number | null | undefined): string {
	if (price == null || price === 0) return "توافقی";

	if (price < 1_000_000) {
		return `${formatPersianNumber(price)} تومان`;
	}

	if (price < 1_000_000_000) {
		const millions = price / 1_000_000;
		const formatted = Number.isInteger(millions) ? millions : Number(millions.toFixed(1));
		return `${toPersianDigits(formatted)} میلیون تومان`;
	}

	const billions = price / 1_000_000_000;
	const formatted = Number.isInteger(billions) ? billions : Number(billions.toFixed(2));
	return `${toPersianDigits(formatted)} میلیارد تومان`;
}

// ۵. فرمت‌بندی هوشمند قیمت برای انواع معامله (فروش یا رهن و اجاره)
export function formatRentPrice(property: Property): string {
	const { deal } = property.data;

	if (deal.discriminant === "rent") {
		const parts: string[] = [];

		if (deal.value.deposit != null && deal.value.deposit > 0) {
			parts.push(`ودیعه: ${formatPrice(deal.value.deposit)}`);
		}

		if (deal.value.monthlyRent != null && deal.value.monthlyRent > 0) {
			parts.push(`اجاره: ${formatPrice(deal.value.monthlyRent)}`);
		}

		return parts.length > 0 ? parts.join(" | ") : "توافقی";
	}

	return deal.value.price ? formatPrice(deal.value.price) : "توافقی";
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
	const location = [data.region.province, data.region.city].filter(Boolean).join("، ");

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