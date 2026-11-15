import type { CollectionEntry } from "astro:content";
import { toPersianDigits, formatPersianNumber, formatPersianPrice } from "./numbers";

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
export function formatPrice(price: number | null | undefined, fallback = "تماس بگیرید"): string {
	if (price == null || price === 0) return fallback;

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
	const hasMonthlyRent = deal.value.monthlyRent != null && deal.value.monthlyRent > 0;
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
export function formatCardPrice(property: Property, fallback = "تماس‌بگیرید"): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice ? `${formatPersianNumber(info.price)} تومان` : fallback;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianNumber(info.deposit)} تومان`;
	}

	if (info.hasDeposit || info.hasMonthlyRent) {
		const depositText = info.hasDeposit ? `${formatPersianNumber(info.deposit)} تومان` : fallback;
		const rentText = info.hasMonthlyRent ? `${formatPersianNumber(info.monthlyRent)} تومان` : fallback;
		return `${depositText} / ${rentText}`;
	}

	return fallback;
}

// فرمت متنی دقیق به تومان (مناسب SEO، اشتراک‌گذاری و پیام آماده)
export function formatExactDealPrice(property: Property, fallback = "تماس بگیرید"): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice ? `قیمت: ${formatPersianPrice(info.price)} تومان` : `قیمت: ${fallback}`;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianPrice(info.deposit)} تومان`;
	}

	const parts: string[] = [];
	if (info.hasDeposit) parts.push(`رهن: ${formatPersianPrice(info.deposit)} تومان`);
	if (info.hasMonthlyRent) parts.push(`اجاره: ${formatPersianPrice(info.monthlyRent)} تومان`);

	return parts.length > 0 ? parts.join(" | ") : fallback;
}

// ۵. فرمت‌بندی هوشمند قیمت برای انواع معامله (فروش یا رهن و اجاره)
export function formatRentPrice(property: Property, fallback = "تماس بگیرید"): string {
	const info = getDealPriceInfo(property);

	if (info.type === "rent") {
		if (info.isFullMortgage) {
			return `رهن کامل: ${formatPrice(info.deposit, fallback)}`;
		}

		const parts: string[] = [];
		if (info.hasDeposit) parts.push(`ودیعه: ${formatPrice(info.deposit, fallback)}`);
		if (info.hasMonthlyRent) parts.push(`اجاره: ${formatPrice(info.monthlyRent, fallback)}`);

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

// ۹. استخراج امن مختصات جغرافیایی ملک
export function getPropertyCoordinates(data: Property["data"]) {
	if (
		data.coordinates &&
		typeof data.coordinates.lat === "number" &&
		typeof data.coordinates.lng === "number"
	) {
		return { lat: data.coordinates.lat, lng: data.coordinates.lng, hasValidCoordinates: true };
	}
	if (typeof data.latitude === "number" && typeof data.longitude === "number") {
		return { lat: data.latitude, lng: data.longitude, hasValidCoordinates: true };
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
	return starterMessage ? `${cleanBase}?text=${encodeURIComponent(starterMessage)}` : cleanBase;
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
	const rawTelegram = hasCustomAgent ? agentData.telegram : socialDefaults?.telegram;
	const rawBale = hasCustomAgent ? agentData.bale : socialDefaults?.bale;
	const rawWhatsapp = hasCustomAgent ? agentData.whatsapp : socialDefaults?.whatsapp;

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
	const featuresText = features.length > 0 ? `دارای ${features.join("، ")}` : "";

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

	const yearText = hasYearBuilt ? `ساخت ${toPersianDigits(data.yearBuilt)}` : "";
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
		autoDescription.length > 160 ? `${autoDescription.slice(0, 157)}...` : autoDescription;

	const shareSpecs = [floorText, yearText ? `سال ${yearText}` : ""].filter(Boolean);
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