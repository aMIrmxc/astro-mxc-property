import { toPersianDigits, toEnglishDigits } from "./numbers";
import {
	type Property,
	getPropertyTypeLabel,
	getDealTypeLabel,
	getCategorySlug,
	categoryLabels,
	formatRentPrice,
	formatPrice,
	getDealPriceInfo,
} from "./property";

export type PagefindEntry = [key: string, value: string];

// محاسبه سال جاری شمسی یک‌بار در سطح ماژول (به جای ساخت Intl در رندر هر ملک)
const CURRENT_JALALI_YEAR =
	Number(
		toEnglishDigits(
			new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric" }).format(new Date()),
		).replace(/\D/g, ""),
	) || 1405;

const PROPERTY_TYPE_SYNONYMS: Record<string, string> = {
	apartment: "آپارتمان واحد مجتمع مسکونی",
	villa: "ویلایی ویلا خانه منزل حیاط دار مستقل",
	commercial: "تجاری اداری مغازه دفتر کار مطب شرکت",
};

export const normalizePersianText = (text: string): string =>
	text
		.replace(/[يى]/g, "ی")
		.replace(/ك/g, "ک")
		.replace(/[ةۀ]/g, "ه")
		.replace(/\s+/g, " ")
		.trim();

export const toSearchableToken = (text: string): string =>
	normalizePersianText(toEnglishDigits(text).replace(/\u200c/g, " "));

export const dedupeWords = (text: string): string =>
	Array.from(new Set(text.split(/\s+/).filter(Boolean))).join(" ");

export const stripMarkdown = (md?: string): string => {
	if (!md) return "";
	return md
		.replace(/```[\s\S]*?```/g, " ")
		.replace(/`[^`]*`/g, " ")
		.replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
		.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
		.replace(/^:::+.*$/gm, " ")
		.replace(/<[^>]+>/g, " ")
		.replace(/[#*_~>|]/g, " ")
		.replace(/\s+/g, " ")
		.trim();
};

const getAreaBucket = (area?: number): string | null => {
	if (area === undefined) return null;
	if (area < 70) return "زیر ۷۰ متر";
	if (area < 100) return "۷۰ تا ۱۰۰ متر";
	if (area < 150) return "۱۰۰ تا ۱۵۰ متر";
	if (area < 200) return "۱۵۰ تا ۲۰۰ متر";
	if (area < 300) return "۲۰۰ تا ۳۰۰ متر";
	return "بالای ۳۰۰ متر";
};

const getBuildingAgeBucket = (yearBuilt?: number): string | null => {
	if (yearBuilt === undefined) return null;
	const age = CURRENT_JALALI_YEAR - yearBuilt;
	if (age <= 1) return "نوساز";
	if (age <= 5) return "۱ تا ۵ سال ساخت";
	if (age <= 10) return "۵ تا ۱۰ سال ساخت";
	if (age <= 20) return "۱۰ تا ۲۰ سال ساخت";
	return "بالای ۲۰ سال ساخت";
};

const getPriceBucket = (property: Property): string => {
	const info = getDealPriceInfo(property);
	if (info.type === "sale") {
		const price = info.price ?? 0;
		if (price <= 0) return "توافقی";
		if (price < 5_000_000_000) return "تا ۵ میلیارد";
		if (price < 10_000_000_000) return "۵ تا ۱۰ میلیارد";
		if (price < 20_000_000_000) return "۱۰ تا ۲۰ میلیارد";
		if (price < 30_000_000_000) return "۲۰ تا ۳۰ میلیارد";
		if (price < 40_000_000_000) return "۳۰ تا ۴۰ میلیارد";
		if (price < 50_000_000_000) return "۴۰ تا ۵۰ میلیارد";
		return "بالای ۵۰ میلیارد";
	}
	if (!info.hasPrice) return "توافقی";
	if (info.isFullMortgage) return "رهن کامل";
	return "رهن و اجاره";
};

const pushIf = (arr: PagefindEntry[], key: string, val?: string | null) => {
	if (val) arr.push([key, val]);
};

export interface BuildPropertyPagefindInput {
	property: Property;
	thumbnailSrc?: string;
	thumbnailAlt?: string;
	agentName?: string | null;
	agentPhone?: string | null;
}

export function buildPropertyPagefindData({
	property,
	thumbnailSrc,
	thumbnailAlt,
	agentName,
	agentPhone,
}: BuildPropertyPagefindInput) {
	const { data } = property;
	const shouldIndex = data.indexInSearch !== false && data.status === "موجود";

	if (!shouldIndex) {
		return { shouldIndex: false as const };
	}

	const dealTypeLabel = getDealTypeLabel(data.deal.discriminant);
	const propertyTypeLabel = getPropertyTypeLabel(data.propertyType);
	const categoryLabel =
		categoryLabels[getCategorySlug(property)] ?? `${dealTypeLabel} ${propertyTypeLabel}`.trim();
	const formattedPrice = formatRentPrice(property);
	const priceInfo = getDealPriceInfo(property);

	const districtLabel =
		data.district !== undefined ? `منطقه ${toPersianDigits(data.district)}` : null;
	const neighborhoodLabel = data.neighborhood?.trim() || null;

	const locationText = [data.region.province, data.region.city, districtLabel, neighborhoodLabel]
		.filter(Boolean)
		.join("، ");

	const floorText =
		data.floor !== undefined
			? data.floor === 0
				? "طبقه همکف"
				: data.floor < 0
					? `زیرزمین ${toPersianDigits(Math.abs(data.floor))}`
					: `طبقه ${toPersianDigits(data.floor)}${
							data.totalFloors !== undefined ? ` از ${toPersianDigits(data.totalFloors)}` : ""
						}`
			: null;

	const areaBucket = getAreaBucket(data.area);
	const priceBucket = getPriceBucket(property);
	const ageBucket = getBuildingAgeBucket(data.yearBuilt);

	const booleanAmenities = [
		data.hasParking ? "پارکینگ" : null,
		data.hasElevator ? "آسانسور" : null,
		data.hasStorage ? "انباری" : null,
		data.hasBalcony ? "بالکن" : null,
	].filter(Boolean) as string[];

	const extraFeatures = [
		data.additionalFeatures?.coolingHeating?.trim() &&
			`سرمایش و گرمایش ${data.additionalFeatures.coolingHeating.trim()}`,
		data.additionalFeatures?.floorMaterial?.trim() &&
			`کف ${data.additionalFeatures.floorMaterial.trim()}`,
		data.additionalFeatures?.restroom?.trim() &&
			`سرویس بهداشتی ${data.additionalFeatures.restroom.trim()}`,
		data.additionalFeatures?.waterHeater?.trim() &&
			`آبگرمکن ${data.additionalFeatures.waterHeater.trim()}`,
		data.additionalFeatures?.documentStatus?.trim() &&
			`سند ${data.additionalFeatures.documentStatus.trim()}`,
		data.additionalFeatures?.amenities?.trim(),
	].filter(Boolean) as string[];

	// مقادیر مرتب‌سازی فشرده (معادل رهن برای مقایسه عادلانه با رهن کامل)
	const numericSortPrice =
		priceInfo.type === "sale"
			? (priceInfo.price ?? 0)
			: (priceInfo.deposit ?? 0) + (priceInfo.monthlyRent ?? 0) * 33;

	const sortPricePadded =
		numericSortPrice > 0
			? String(Math.max(1, Math.round(numericSortPrice / 1_000))).padStart(10, "0")
			: null;

	const sortAreaPadded =
		data.area !== undefined && data.area > 0
			? String(Math.round(data.area)).padStart(6, "0")
			: null;

	const epochMinutes =
		data.publishDate instanceof Date && !Number.isNaN(data.publishDate.getTime())
			? Math.floor(data.publishDate.getTime() / 60_000)
			: 0;
	const sortDateCompact = epochMinutes > 0 ? String(epochMinutes).padStart(9, "0") : null;
	const sortFeaturedComposite = `${data.pinned ? "1" : "0"}_${sortDateCompact ?? "000000000"}`;

	// متادیتای کارت نتایج
	const metaEntries: PagefindEntry[] = [
		["code", property.id],
		["dealType", dealTypeLabel],
		["category", categoryLabel],
		["price", formattedPrice],
		["location", locationText],
	];
	if (thumbnailSrc) {
		pushIf(metaEntries, "image", thumbnailSrc);
		pushIf(metaEntries, "image_alt", thumbnailAlt || data.title);
	}
	pushIf(metaEntries, "district", districtLabel);
	pushIf(metaEntries, "neighborhood", neighborhoodLabel);
	pushIf(metaEntries, "area", data.area !== undefined ? `${toPersianDigits(data.area)} متر` : null);
	pushIf(
		metaEntries,
		"rooms",
		data.rooms !== undefined
			? data.rooms === 0
				? "بدون اتاق"
				: `${toPersianDigits(data.rooms)} اتاق`
			: null,
	);
	pushIf(metaEntries, "floor", floorText);
	pushIf(
		metaEntries,
		"yearBuilt",
		data.yearBuilt !== undefined ? toPersianDigits(data.yearBuilt) : null,
	);
	pushIf(metaEntries, "agent", agentName?.trim());
	if (data.pinned) pushIf(metaEntries, "pinned", "ویژه");

	// فیلترهای جستجوی پیشرفته
	const filterEntries: PagefindEntry[] = [
		["نوع معامله", dealTypeLabel],
		["نوع ملک", propertyTypeLabel],
		["استان", data.region.province],
		["شهر", data.region.city],
		["بازه قیمت", priceBucket],
	];
	pushIf(filterEntries, "منطقه", districtLabel);
	pushIf(filterEntries, "محله", neighborhoodLabel);
	pushIf(
		filterEntries,
		"تعداد اتاق",
		data.rooms !== undefined
			? data.rooms === 0
				? "بدون اتاق"
				: `${toPersianDigits(data.rooms)} خواب`
			: null,
	);
	pushIf(filterEntries, "بازه متراژ", areaBucket);
	pushIf(filterEntries, "سن بنا", ageBucket);
	for (const amenity of booleanAmenities) {
		filterEntries.push(["امکانات", amenity]);
	}
	pushIf(filterEntries, "مشاور", agentName?.trim());
	if (data.pinned) filterEntries.push(["ویژگی آگهی", "پیشنهاد ویژه"]);

	// کلیدهای مرتب‌سازی
	const sortEntries: PagefindEntry[] = [];
	pushIf(sortEntries, "price", sortPricePadded);
	sortEntries.push(["featured", sortFeaturedComposite]);
	pushIf(sortEntries, "date", sortDateCompact);
	pushIf(sortEntries, "area", sortAreaPadded);

	// متن‌های جستجوی وزن‌دهی‌شده
	const searchablePriceParts: string[] = [];
	if (priceInfo.type === "sale" && priceInfo.hasPrice) {
		searchablePriceParts.push(formatPrice(priceInfo.price));
	} else if (priceInfo.type === "rent") {
		if (priceInfo.isFullMortgage) {
			searchablePriceParts.push(`رهن کامل ${formatPrice(priceInfo.deposit)}`);
		} else {
			if (priceInfo.hasDeposit) searchablePriceParts.push(`ودیعه ${formatPrice(priceInfo.deposit)}`);
			if (priceInfo.hasMonthlyRent) {
				searchablePriceParts.push(`اجاره ${formatPrice(priceInfo.monthlyRent)}`);
			}
		}
	}
	if (priceBucket === "توافقی" || priceBucket === "رهن کامل") {
		searchablePriceParts.push(priceBucket);
	}

	const normalizedTitle = toSearchableToken(data.title);
	const hasNormalizedTitleDiff = normalizedTitle !== data.title.trim();

	const dealSynonyms =
		data.deal.discriminant === "sale" ? "فروش خرید معامله" : "رهن اجاره کرایه";
	const propertySynonyms = PROPERTY_TYPE_SYNONYMS[data.propertyType] ?? propertyTypeLabel;

	const weightedTexts = [
		{ weight: 6, text: toSearchableToken(`${locationText} ${categoryLabel}`) },
		{
			weight: 4,
			text: toSearchableToken(
				[
					data.area !== undefined ? `${data.area} متر` : null,
					data.rooms !== undefined
						? data.rooms === 0
							? "بدون اتاق سوئیت"
							: `${data.rooms} خواب ${data.rooms} خوابه ${data.rooms} اتاق`
						: null,
					floorText,
					data.yearBuilt !== undefined
						? `ساخت ${data.yearBuilt}${ageBucket ? ` ${ageBucket}` : ""}`
						: null,
					...searchablePriceParts,
				]
					.filter(Boolean)
					.join(" "),
			),
		},
		{
			weight: 3,
			text: toSearchableToken(
				[
					data.pinned ? "پیشنهاد ویژه" : null,
					data.hasBalcony ? "تراس" : null,
					...booleanAmenities,
					...extraFeatures,
				]
					.filter(Boolean)
					.join(" "),
			),
		},
		{ weight: 2, text: dedupeWords(toSearchableToken(stripMarkdown(property.body))) },
		{
			weight: 1,
			text: dedupeWords(
				toSearchableToken(
					[
						`کد ملک ${property.id} کد آگهی`,
						dealSynonyms,
						propertySynonyms,
						agentName?.trim(),
						agentPhone?.trim(),
					]
						.filter(Boolean)
						.join(" "),
				),
			),
		},
	].filter((item) => Boolean(item.text));

	return {
		shouldIndex: true as const,
		title: data.title,
		normalizedTitle: hasNormalizedTitleDiff ? normalizedTitle : null,
		metaEntries,
		filterEntries,
		sortEntries,
		weightedTexts,
	};
}