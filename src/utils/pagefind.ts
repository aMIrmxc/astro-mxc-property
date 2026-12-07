import { lang } from "@/data/settings";
import { t } from "@/i18n";
import { toEnglishDigits, toLocalDigits } from "./numbers";
import {
	categoryLabels,
	formatPrice,
	formatRentPrice,
	getCategorySlug,
	getDealPriceInfo,
	getDealTypeLabel,
	getPropertyTypeLabel,
	getStatusLabel,
	type Property,
} from "./property";

export type PagefindEntry = [key: string, value: string];

// محاسبه سال جاری یک‌بار در سطح ماژول (شمسی برای فارسی و میلادی برای انگلیسی)
const CURRENT_YEAR =
	Number(
		toEnglishDigits(
			new Intl.DateTimeFormat(lang === "fa" ? "fa-IR-u-ca-persian" : "en-US", {
				year: "numeric",
			}).format(new Date()),
		).replace(/\D/g, ""),
	) || (lang === "fa" ? 1405 : new Date().getFullYear());

export const normalizePersianText = (text: string): string =>
	text.replace(/[يى]/g, "ی").replace(/ك/g, "ک").replace(/[ةۀ]/g, "ه").replace(/\s+/g, " ").trim();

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
	const buckets = t.search.areaBuckets;
	if (area < 70) return buckets[0];
	if (area < 100) return buckets[1];
	if (area < 150) return buckets[2];
	if (area < 200) return buckets[3];
	if (area < 300) return buckets[4];
	return buckets[5];
};

const getBuildingAgeBucket = (yearBuilt?: number): string | null => {
	if (yearBuilt === undefined) return null;
	const buckets = t.search.ageBuckets;
	const age = CURRENT_YEAR - yearBuilt;
	if (age <= 1) return buckets[0];
	if (age <= 5) return buckets[1];
	if (age <= 10) return buckets[2];
	if (age <= 20) return buckets[3];
	return buckets[4];
};

const getPriceBucket = (property: Property): string => {
	const info = getDealPriceInfo(property);
	const buckets = t.search.priceBuckets;

	if (info.type === "sale") {
		const price = info.price ?? 0;
		if (price <= 0) return buckets.negotiable;
		if (lang === "en") {
			if (price < 200_000) return buckets.values[0];
			if (price < 500_000) return buckets.values[1];
			if (price < 1_000_000) return buckets.values[2];
			if (price < 2_000_000) return buckets.values[3];
			if (price < 5_000_000) return buckets.values[4];
			return buckets.values[5];
		}
		if (price < 5_000_000_000) return buckets.values[0];
		if (price < 10_000_000_000) return buckets.values[1];
		if (price < 20_000_000_000) return buckets.values[2];
		if (price < 30_000_000_000) return buckets.values[3];
		if (price < 40_000_000_000) return buckets.values[4];
		if (price < 50_000_000_000) return buckets.values[5];
		return buckets.values[6];
	}
	if (!info.hasPrice) return buckets.negotiable;
	if (info.isFullMortgage) return buckets.fullMortgage;
	return buckets.rentAndDeposit;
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
	const shouldIndex = data.indexInSearch !== false && data.status === "available";

	if (!shouldIndex) {
		return { shouldIndex: false as const };
	}

	const dealTypeLabel = getDealTypeLabel(data.deal.discriminant);
	const propertyTypeLabel = getPropertyTypeLabel(data.propertyType);
	const categoryLabel =
		categoryLabels[getCategorySlug(property)] ?? `${dealTypeLabel} ${propertyTypeLabel}`.trim();
	const formattedPrice = formatRentPrice(property);
	const priceInfo = getDealPriceInfo(property);
	const filterGroups = t.search.filterGroups;
	const synonyms = t.search.synonyms;

	const districtLabel =
		data.district !== undefined
			? `${t.propertyCard.districtPrefix} ${toLocalDigits(data.district)}`
			: null;
	const neighborhoodLabel = data.neighborhood?.trim()
		? `${t.propertyCard.neighborhoodPrefix} ${data.neighborhood.trim()}`
		: null;

	const locationText = [data.region.province, data.region.city, districtLabel, neighborhoodLabel]
		.filter(Boolean)
		.join(t.propertyDetails.seo.listSeparator);

	const floorText =
		data.floor !== undefined
			? data.floor === 0
				? t.propertyCard.groundFloor
				: data.floor < 0
					? `${t.search.basementPrefix} ${toLocalDigits(Math.abs(data.floor))}`
					: `${t.propertyCard.floorPrefix} ${toLocalDigits(data.floor)}${
							data.totalFloors !== undefined
								? ` ${t.propertyCard.ofTotalFloors} ${toLocalDigits(data.totalFloors)}`
								: ""
						}`
			: null;

	const areaBucket = getAreaBucket(data.area);
	const priceBucket = getPriceBucket(property);
	const ageBucket = getBuildingAgeBucket(data.yearBuilt);

	const booleanAmenities = [
		data.hasParking ? t.propertyDetails.features.parking : null,
		data.hasElevator ? t.propertyDetails.features.elevator : null,
		data.hasStorage ? t.propertyDetails.features.storage : null,
		data.hasBalcony ? t.propertyDetails.features.balcony : null,
	].filter(Boolean) as string[];

	const extraFeatures = [
		data.additionalFeatures?.coolingHeating?.trim() &&
			`${synonyms.coolingHeatingPrefix} ${data.additionalFeatures.coolingHeating.trim()}`,
		data.additionalFeatures?.floorMaterial?.trim() &&
			`${synonyms.floorMaterialPrefix} ${data.additionalFeatures.floorMaterial.trim()}`,
		data.additionalFeatures?.restroom?.trim() &&
			`${synonyms.restroomPrefix} ${data.additionalFeatures.restroom.trim()}`,
		data.additionalFeatures?.waterHeater?.trim() &&
			`${synonyms.waterHeaterPrefix} ${data.additionalFeatures.waterHeater.trim()}`,
		data.additionalFeatures?.documentStatus?.trim() &&
			`${synonyms.documentStatusPrefix} ${data.additionalFeatures.documentStatus.trim()}`,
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
		["status", getStatusLabel(data.status)],
	];
	if (thumbnailSrc) {
		pushIf(metaEntries, "image", thumbnailSrc);
		pushIf(metaEntries, "image_alt", thumbnailAlt || data.title);
	}
	pushIf(metaEntries, "district", districtLabel);
	pushIf(metaEntries, "neighborhood", neighborhoodLabel);
	pushIf(
		metaEntries,
		"area",
		data.area !== undefined ? `${toLocalDigits(data.area)} ${t.common.areaUnit}` : null,
	);
	pushIf(
		metaEntries,
		"rooms",
		data.rooms !== undefined
			? data.rooms === 0
				? t.search.noRooms
				: `${toLocalDigits(data.rooms)} ${t.propertyCard.roomSuffix}`
			: null,
	);
	pushIf(metaEntries, "floor", floorText);
	pushIf(
		metaEntries,
		"yearBuilt",
		data.yearBuilt !== undefined ? toLocalDigits(data.yearBuilt) : null,
	);
	pushIf(metaEntries, "agent", agentName?.trim());
	if (data.pinned) pushIf(metaEntries, "pinned", t.search.featuredValue);

	// فیلترهای جستجوی پیشرفته
	const filterEntries: PagefindEntry[] = [
		[filterGroups.dealType, dealTypeLabel],
		[filterGroups.propertyType, propertyTypeLabel],
		[filterGroups.province, data.region.province],
		[filterGroups.city, data.region.city],
		[filterGroups.priceRange, priceBucket],
	];
	pushIf(filterEntries, filterGroups.district, districtLabel);
	pushIf(filterEntries, filterGroups.neighborhood, neighborhoodLabel);
	pushIf(
		filterEntries,
		filterGroups.rooms,
		data.rooms !== undefined
			? data.rooms === 0
				? t.search.noRooms
				: `${toLocalDigits(data.rooms)} ${t.search.roomFilterSuffix}`
			: null,
	);
	pushIf(filterEntries, filterGroups.areaRange, areaBucket);
	pushIf(filterEntries, filterGroups.buildingAge, ageBucket);
	for (const amenity of booleanAmenities) {
		filterEntries.push([filterGroups.amenities, amenity]);
	}
	pushIf(filterEntries, filterGroups.agent, agentName?.trim());
	if (data.pinned) filterEntries.push([filterGroups.adFeature, t.search.featuredValue]);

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
			searchablePriceParts.push(`${synonyms.fullMortgagePrefix} ${formatPrice(priceInfo.deposit)}`);
		} else {
			if (priceInfo.hasDeposit) {
				searchablePriceParts.push(`${synonyms.depositPrefix} ${formatPrice(priceInfo.deposit)}`);
			}
			if (priceInfo.hasMonthlyRent) {
				searchablePriceParts.push(`${synonyms.rentPrefix} ${formatPrice(priceInfo.monthlyRent)}`);
			}
		}
	}
	if (
		priceBucket === t.search.priceBuckets.negotiable ||
		priceBucket === t.search.priceBuckets.fullMortgage
	) {
		searchablePriceParts.push(priceBucket);
	}

	const normalizedTitle = toSearchableToken(data.title);
	const hasNormalizedTitleDiff = normalizedTitle !== data.title.trim();

	const dealSynonyms = data.deal.discriminant === "sale" ? synonyms.sale : synonyms.rent;
	const propertySynonyms = synonyms[data.propertyType] ?? propertyTypeLabel;

	const weightedTexts = [
		{ weight: 6, text: toSearchableToken(`${locationText} ${categoryLabel}`) },
		{
			weight: 4,
			text: toSearchableToken(
				[
					data.area !== undefined ? `${data.area} ${t.common.areaUnit}` : null,
					data.rooms !== undefined
						? data.rooms === 0
							? synonyms.suiteKeyword
							: synonyms.bedroomKeywords(String(data.rooms))
						: null,
					floorText,
					data.yearBuilt !== undefined
						? `${t.search.builtPrefix} ${data.yearBuilt}${ageBucket ? ` ${ageBucket}` : ""}`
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
					data.pinned ? t.search.featuredValue : null,
					data.hasBalcony ? synonyms.balconyAlt : null,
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
						`${synonyms.codeKeywords} ${property.id}`,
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
