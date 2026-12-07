// src/utils/neighborhood.ts

import { lang } from "@/data/settings";

export interface NeighborhoodFilterCriteria {
	province?: string | null;
	city?: string | null;
	discriminant?: string | null;
	propertyType?: string | null;
}

/**
 * استخراج محله‌های موجود به صورت یکتا و مرتب‌شده
 * سازگار با داده‌های کالکشن Astro و آبجکت‌های نرمالایز شده
 */
export function getAvailableNeighborhoods(
	properties: Array<any>,
	criteria?: NeighborhoodFilterCriteria,
): string[] {
	if (!Array.isArray(properties)) return [];

	const result = new Set<string>();

	for (const item of properties) {
		const data = item.data || item;

		const province = data.province ?? data.region?.province;
		const city = data.city ?? data.region?.city;
		const discriminant = data.discriminant ?? data.deal?.discriminant;
		const propertyType = data.propertyType;
		const neighborhood = data.neighborhood;

		// اعمال فیلترهای اختیاری
		if (criteria?.province && province !== criteria.province) continue;
		if (criteria?.city && city !== criteria.city) continue;
		if (criteria?.discriminant && discriminant !== criteria.discriminant) continue;
		if (criteria?.propertyType && propertyType !== criteria.propertyType) continue;

		if (typeof neighborhood === "string") {
			const trimmed = neighborhood.trim();
			if (trimmed) {
				result.add(trimmed);
			}
		}
	}

	return Array.from(result).sort((a, b) => a.localeCompare(b, lang === "fa" ? "fa" : "en"));
}
