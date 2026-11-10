// src/utils/district.ts

export interface DistrictFilterCriteria {
	province?: string | null;
	city?: string | null;
	discriminant?: string | null;
	propertyType?: string | null;
}

/**
 * استخراج مناطق شهرداری موجود به صورت یکتا و مرتب‌شده
 * سازگار با داده‌های کالکشن Astro و آبجکت‌های نرمالایز شده
 */
export function getAvailableDistricts(
	properties: Array<any>,
	criteria?: DistrictFilterCriteria,
): number[] {
	if (!Array.isArray(properties)) return [];

	const result = new Set<number>();

	for (const item of properties) {
		const data = item.data || item;

		const province = data.province ?? data.region?.province;
		const city = data.city ?? data.region?.city;
		const discriminant = data.discriminant ?? data.deal?.discriminant;
		const propertyType = data.propertyType;
		const district = data.district;

		// اعمال فیلترهای اختیاری
		if (criteria?.province && province !== criteria.province) continue;
		if (criteria?.city && city !== criteria.city) continue;
		if (criteria?.discriminant && discriminant !== criteria.discriminant) continue;
		if (criteria?.propertyType && propertyType !== criteria.propertyType) continue;

		if (district !== null && district !== undefined && district !== "") {
			const num = Number(district);
			if (!Number.isNaN(num)) {
				result.add(num);
			}
		}
	}

	return Array.from(result).sort((a, b) => a - b);
}