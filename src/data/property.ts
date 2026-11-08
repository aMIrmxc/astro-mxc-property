import { type CollectionEntry, getCollection } from "astro:content";
import { maxAllowedProperties } from "./settings";

/** 
 * گرفتن آگهی‌های معتبر و فعال
 * املاک «فروخته‌شده» و «اجاره‌ شده» تحت هیچ شرایطی لود نمی‌شوند.
 * در صورتی که تعداد آگهی‌ها بیشتر از سقف مجاز باشد، فقط به تعداد مجاز (آگهی‌های اول)
 * انتخاب شده و تمام آگهی‌های اضافه به‌طور کامل حذف می‌شوند.
 */
export async function getAllProperties(): Promise<CollectionEntry<"properties">[]> {
	const properties = await getCollection("properties", ({ data }) => {
		return data.status === "موجود";
	});

	const limit = maxAllowedProperties;

	// فقط تعداد مجاز آگهی اول انتخاب شده و آگهی‌های اضافه بعد از آن حذف می‌شوند
	if (typeof limit === "number" && limit > 0) {
		return properties.slice(0, limit);
	}

	return properties;
}

/** مرتب‌سازی بر اساس تاریخ (جدیدترین‌ها) */
export function sortPropertiesByDate(properties: CollectionEntry<"properties">[]) {
	return properties.sort((a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime());
}

/** استخراج تمام ترکیب‌های یکتای (استان/شهر/نوع‌معامله/نوع‌ملک) برای ساخت صفحات استاتیک */
export function getUniquePropertyPaths(properties: CollectionEntry<"properties">[]) {
	const paths = new Set<string>();
	
	properties.forEach((prop) => {
		const { region, deal, propertyType } = prop.data;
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