// src/utils/propertySort.ts
// تنظیمات و منطق مرتب‌سازی آگهی‌ها (مشترک بین جستجوی Pagefind و لیست‌های املاک)

export interface PropertySortOption {
	value: string;
	label: string;
}

// ! تنها منبع تعریف گزینه‌های مرتب‌سازی؛ افزودن/حذف گزینه فقط از همین‌جا انجام شود
export const PROPERTY_SORT_OPTIONS: readonly PropertySortOption[] = [
	{ value: "date:desc", label: "جدیدترین آگهی" },
	{ value: "price:asc", label: "ارزان‌ترین" },
	{ value: "price:desc", label: "گران‌ترین" },
	{ value: "area:desc", label: "بیشترین متراژ" },
	{ value: "area:asc", label: "کمترین متراژ" },
];

export const DEFAULT_PROPERTY_SORT = "date:desc";

const SORT_VALUES = new Set<string>(PROPERTY_SORT_OPTIONS.map((opt) => opt.value));

// اعتبارسنجی مقدار ورودی (مثلاً از URL) و بازگشت ایمن به حالت پیش‌فرض
export function normalizePropertySort(value: string | null | undefined): string {
	return value && SORT_VALUES.has(value) ? value : DEFAULT_PROPERTY_SORT;
}

// ساخت payload مرتب‌سازی Pagefind؛ همیشه یک sort معتبر برمی‌گرداند
export function buildPropertySortPayload(
	value: string | null | undefined,
): Record<string, "asc" | "desc"> {
	const [field, direction] = normalizePropertySort(value).split(":");
	return { [field]: direction === "asc" ? "asc" : "desc" };
}