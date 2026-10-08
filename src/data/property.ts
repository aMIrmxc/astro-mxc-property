// src/data/property.ts
import { type CollectionEntry, getCollection } from "astro:content";

/** گرفتن تمام آگهی‌های فعال */
export async function getAllProperties(): Promise<CollectionEntry<"properties">[]> {
	return await getCollection("properties", ({ data }) => {
		// در حالت پروداکشن، آگهی‌های فروخته/اجاره شده را فیلتر می‌کنیم (اختیاری)
		return import.meta.env.PROD ? data.status === "موجود" : true;
	});
}

/** مرتب‌سازی بر اساس تاریخ (جدیدترین‌ها) */
export function sortPropertiesByDate(properties: CollectionEntry<"properties">[]) {
	return properties.sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}

/** استخراج تمام ترکیب‌های یکتای (استان/شهر/نوع‌معامله/نوع‌ملک) برای ساخت صفحات استاتیک */
export function getUniquePropertyPaths(properties: CollectionEntry<"properties">[]) {
	const paths = new Set<string>();
	
	properties.forEach((prop) => {
		const { region , deal, propertyType } = prop.data;
		// ساخت یک کلید یکتا برای جلوگیری از مسیرهای تکراری
		paths.add(`${region.province}|${region.city}|${deal.discriminant}|${propertyType}`);
	});

	return Array.from(paths).map((path) => {
		const [province, city, discriminant, propertyType] = path.split("|");
        return { 
			province: province as string, 
			city: city as string, 
			discriminant: discriminant as string, 
			propertyType: propertyType as string 
		};
	});
}