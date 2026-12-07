import type { CollectionEntry } from "astro:content";
import { lang, type SiteLang } from "@/data/settings";
import { getTranslations } from "@/i18n";
import { formatCompactPrice, formatExactPrice, toLocalDigits } from "./numbers";

export type Property = CollectionEntry<"properties">;

export type DealType = Property["data"]["deal"]["discriminant"];
export type PropertyType = Property["data"]["propertyType"];
export type PropertyStatus = Property["data"]["status"];
export type Category = `${DealType}-${PropertyType}`;

// ۱. دیکشنری‌های استاندارد و زبان‌آگاه
export const PROPERTY_TYPES: Record<PropertyType, string> = getTranslations().propertyTypes;
export const DEAL_TYPES: Record<DealType, string> = getTranslations().dealTypes;
export const categoryLabels: Record<Category, string> = getTranslations().categories;

// ۲. توابع دریافت عنوان با اعتبارسنجی
export function getPropertyTypeLabel(type?: string | null): string {
	if (!type) return "";
	return PROPERTY_TYPES[type as PropertyType] ?? type;
}

export function getDealTypeLabel(deal?: string | null): string {
	if (!deal) return "";
	return DEAL_TYPES[deal as DealType] ?? deal;
}

export function getStatusLabel(status?: string | null, targetLang: SiteLang = lang): string {
	if (!status) return "";
	const statuses = getTranslations(targetLang).status;
	return statuses[status as keyof typeof statuses] ?? status;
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

// ۴. فرمت‌بندی مبالغ به صورت خوانا و با کلمات میلیون/میلیارد
export function formatPrice(price: number | null | undefined, fallback?: string): string {
	return formatCompactPrice(price, fallback);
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
export function formatCardPrice(property: Property, fallback?: string): string {
	const info = getDealPriceInfo(property);
	const labels = getTranslations().propertyCard;
	const resolvedFallback = fallback ?? getTranslations().common.contactForPrice;

	if (info.type === "sale") {
		return info.hasPrice ? formatCompactPrice(info.price, resolvedFallback) : resolvedFallback;
	}

	if (info.isFullMortgage) {
		return `${labels.fullMortgage} ${formatCompactPrice(info.deposit, resolvedFallback)}`;
	}

	if (info.hasDeposit || info.hasMonthlyRent) {
		const depositText = info.hasDeposit
			? formatCompactPrice(info.deposit, resolvedFallback)
			: resolvedFallback;
		const rentText = info.hasMonthlyRent
			? formatCompactPrice(info.monthlyRent, resolvedFallback)
			: resolvedFallback;
		return `${labels.deposit} ${depositText} / ${labels.monthlyRent} ${rentText}`;
	}

	return resolvedFallback;
}

// فرمت متنی دقیق (مناسب SEO، اشتراک‌گذاری و پیام آماده)
export function formatExactDealPrice(property: Property, fallback?: string): string {
	const info = getDealPriceInfo(property);
	const labels = getTranslations().propertyCard;
	const resolvedFallback = fallback ?? getTranslations().common.contactForPrice;

	if (info.type === "sale") {
		return info.hasPrice
			? `${labels.totalPrice} ${formatExactPrice(info.price, resolvedFallback)}`
			: `${labels.totalPrice} ${resolvedFallback}`;
	}

	if (info.isFullMortgage) {
		return `${labels.fullMortgage} ${formatExactPrice(info.deposit, resolvedFallback)}`;
	}

	const parts: string[] = [];
	if (info.hasDeposit) {
		parts.push(`${labels.deposit} ${formatExactPrice(info.deposit, resolvedFallback)}`);
	}
	if (info.hasMonthlyRent) {
		parts.push(`${labels.monthlyRent} ${formatExactPrice(info.monthlyRent, resolvedFallback)}`);
	}

	return parts.length > 0 ? parts.join(" | ") : resolvedFallback;
}

// ۵. فرمت‌بندی هوشمند قیمت برای انواع معامله (فروش یا رهن و اجاره)
export function formatRentPrice(property: Property, fallback?: string): string {
	const info = getDealPriceInfo(property);
	const labels = getTranslations().propertyCard;
	const resolvedFallback = fallback ?? getTranslations().common.contactForPrice;

	if (info.type === "rent") {
		if (info.isFullMortgage) {
			return `${labels.fullMortgage} ${formatCompactPrice(info.deposit, resolvedFallback)}`;
		}

		const parts: string[] = [];
		if (info.hasDeposit) {
			parts.push(`${labels.deposit} ${formatCompactPrice(info.deposit, resolvedFallback)}`);
		}
		if (info.hasMonthlyRent) {
			parts.push(`${labels.monthlyRent} ${formatCompactPrice(info.monthlyRent, resolvedFallback)}`);
		}

		return parts.length > 0 ? parts.join(" | ") : resolvedFallback;
	}

	return info.hasPrice ? formatCompactPrice(info.price, resolvedFallback) : resolvedFallback;
}

// ۶. آدرس اختصاصی ملک با هماهنگی Astro Content Collections
export function getPropertyUrl(property: Property): string {
	return `/properties/${property.id}`;
}

// ۷. بررسی وضعیت فعال و موجود بودن ملک
export function isPublished(property: Property): boolean {
	return property.data.status === "available";
}

// ۸. ساخت خودکار خلاصه مشخصات با مدیریت فیلدهای خالی
export function generateDescription(property: Property): string {
	const data = property.data;
	const t = getTranslations();
	const dealLabel = getDealTypeLabel(data.deal.discriminant);
	const propLabel = getPropertyTypeLabel(data.propertyType);
	const location = [data.region.province, data.region.city]
		.filter(Boolean)
		.join(t.propertyDetails.seo.listSeparator);

	const parts = [
		`${dealLabel} ${propLabel} ${t.propertyDetails.seo.inLocation(location)}`,
		data.district ? `${t.propertyCard.districtPrefix} ${toLocalDigits(data.district)}` : null,
		data.area ? `${toLocalDigits(data.area)} ${t.common.areaUnit}` : null,
		data.builtArea ? `${toLocalDigits(data.builtArea)} ${t.common.builtAreaUnit}` : null,
		data.rooms ? `${toLocalDigits(data.rooms)} ${t.propertyCard.roomSuffix}` : null,
		data.yearBuilt ? `${t.propertyCard.builtPrefix} ${toLocalDigits(data.yearBuilt)}` : null,
		formatRentPrice(property),
	].filter(Boolean);

	return `${parts.join(t.propertyDetails.seo.listSeparator)}.`;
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
		agentId && agentId !== "default" ? agentsList?.find((a: any) => a.id === agentId) : null;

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
	const t = getTranslations();
	const { seo, share, features: featureLabels } = t.propertyDetails;
	const propertyTypeLabel = getPropertyTypeLabel(data.propertyType);
	const dealTypeLabel = getDealTypeLabel(data.deal.discriminant);

	const hasArea = data.area !== null && data.area !== undefined;
	const hasBuiltArea = data.builtArea !== null && data.builtArea !== undefined;
	const hasRooms = data.rooms !== null && data.rooms !== undefined;
	const hasFloor = data.floor !== null && data.floor !== undefined;
	const hasYearBuilt = data.yearBuilt !== null && data.yearBuilt !== undefined;

	const features: string[] = [];
	if (data.hasParking) features.push(featureLabels.parking);
	if (data.hasElevator) features.push(featureLabels.elevator);
	if (data.hasStorage) features.push(featureLabels.storage);
	if (data.hasBalcony) features.push(featureLabels.balcony);
	const featuresText = features.length > 0 ? seo.hasFeatures(features.join(seo.listSeparator)) : "";

	const locationText = [
		data.region.province,
		data.region.city,
		data.district ? `${t.propertyCard.districtPrefix} ${toLocalDigits(data.district)}` : null,
		data.neighborhood || null,
	]
		.filter(Boolean)
		.join(seo.listSeparator);

	const floorText = hasFloor
		? seo.floorLabel(
				data.floor as number,
				data.floor === 0 ? t.propertyCard.groundFloor : toLocalDigits(data.floor),
				data.totalFloors ? toLocalDigits(data.totalFloors) : undefined,
			)
		: "";

	const yearText = hasYearBuilt ? seo.yearBuiltLabel(toLocalDigits(data.yearBuilt)) : "";
	const priceDetail = formatExactDealPrice(property);

	const areaDesc = [
		hasArea ? seo.areaText(toLocalDigits(data.area)) : null,
		hasBuiltArea ? seo.builtAreaText(toLocalDigits(data.builtArea)) : null,
	]
		.filter(Boolean)
		.join(seo.andSeparator);

	const autoDescription = [
		`${dealTypeLabel} ${propertyTypeLabel}${areaDesc ? ` ${areaDesc}` : ""}${
			hasRooms ? `${seo.listSeparator}${seo.roomsText(toLocalDigits(data.rooms))}` : ""
		}`.trim(),
		seo.inLocation(locationText),
		floorText || null,
		yearText || null,
		featuresText || null,
		priceDetail,
	]
		.filter(Boolean)
		.join(" - ");

	const description =
		autoDescription.length > 160 ? `${autoDescription.slice(0, 157)}...` : autoDescription;

	const shareSpecs = [floorText, yearText].filter(Boolean);
	const shareAreaParts = [
		hasArea ? `${share.areaLabel} ${toLocalDigits(data.area)} ${t.common.areaUnit}` : null,
		hasBuiltArea
			? `${share.builtAreaLabel} ${toLocalDigits(data.builtArea)} ${t.common.areaUnit}`
			: null,
		hasRooms ? seo.roomsText(toLocalDigits(data.rooms)) : null,
	].filter(Boolean);

	const shareText = [
		`🏡 ${dealTypeLabel} ${propertyTypeLabel}: ${data.title}`,
		`📍 ${share.locationLabel} ${locationText}`,
		shareAreaParts.length > 0 ? `📐 ${shareAreaParts.join(" | ")}` : null,
		shareSpecs.length > 0 ? `🏢 ${share.specsLabel} ${shareSpecs.join(" | ")}` : null,
		features.length > 0 ? `✨ ${share.featuresLabel} ${features.join(seo.listSeparator)}` : null,
		data.additionalFeatures?.documentStatus
			? `📄 ${share.documentLabel} ${data.additionalFeatures.documentStatus}`
			: null,
		`💰 ${priceDetail}`,
		data.status !== "available" ? `📌 ${share.statusLabel} ${getStatusLabel(data.status)}` : null,
		`🔑 ${share.codeLabel} ${property.id}`,
		`\n🔗 ${share.moreDetailsLabel}\n${fullUrl}`,
	]
		.filter(Boolean)
		.join("\n");

	const starterMessage = `${share.starterGreeting}
${share.starterCode} ${property.id}
${share.starterTitle} ${data.title}
${priceDetail}
${share.starterLink} ${fullUrl}`;

	return {
		propertyTypeLabel,
		dealTypeLabel,
		description,
		shareText,
		starterMessage,
		specsFlags: { hasArea, hasBuiltArea, hasRooms, hasFloor, hasYearBuilt },
	};
}
