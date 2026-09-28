import type { CollectionEntry } from "astro:content";

export type Property = CollectionEntry<"properties">;

export const categoryLabels = {
  "sale-apartment": "فروش آپارتمان",
  "sale-villa": "فروش ویلا",
  "sale-commercial": "فروش تجاری",
  "rent-apartment": "اجاره آپارتمان",
  "rent-villa": "اجاره ویلا",
  "rent-commercial": "اجاره تجاری",
} as const;

export type Category = keyof typeof categoryLabels;

type DealType = Property["data"]["dealType"];
type PropertyType = Property["data"]["propertyType"];

export function getCategorySlug(property: Property): Category {
  return `${property.data.dealType}-${property.data.propertyType}` as Category;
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

const faNumber = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });

export function formatPrice(price: number): string {
  if (price < 1_000_000) {
    return `${faNumber.format(price)} تومان`;
  }
  if (price < 1_000_000_000) {
    return `${faNumber.format(price / 1_000_000)} میلیون تومان`;
  }
  return `${faNumber.format(price / 1_000_000_000)} میلیارد تومان`;
}

export function formatRentPrice(property: Property): string {
  const { dealType, price, deposit, rent } = property.data;
  if (dealType === "rent") {
    const parts: string[] = [];
    if (deposit != null) {
      parts.push(`ودیعه: ${formatPrice(deposit)}`);
    }
    if (rent != null) {
      parts.push(`اجاره ماهانه: ${formatPrice(rent)}`);
    }
    return parts.length > 0 ? parts.join(" | ") : formatPrice(price);
  }
  return formatPrice(price);
}

function slugify(text: string): string {
  return text.trim().replace(/\s+/g, "-");
}

export function getPropertyUrl(property: Property): string {
  const category = getCategorySlug(property);
  return `/${slugify(property.data.province)}/${slugify(property.data.city)}/${category}/${property.id}`;
}

export function isPublished(property: Property): boolean {
  if (property.data.status !== "available") {
    return false;
  }
  if (property.data.expiryDate && property.data.expiryDate.getTime() < Date.now()) {
    return false;
  }
  return true;
}

export function generateDescription(property: Property): string {
  const data = property.data;
  const category = categoryLabels[getCategorySlug(property)];
  const parts = [
    `${category} در ${data.city}`,
    data.district ? `منطقه ${data.district}` : null,
    `${faNumber.format(data.area)} متر`,
    `${faNumber.format(data.rooms)} اتاق`,
    data.yearBuilt != null ? `ساخت ${faNumber.format(data.yearBuilt)}` : null,
    formatRentPrice(property),
  ].filter(Boolean);
  return `${parts.join("، ")}.`;
}
