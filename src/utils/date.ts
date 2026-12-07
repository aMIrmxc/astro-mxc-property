import type { CollectionEntry } from "astro:content";
import { lang, type SiteLang } from "@/data/settings";
import { siteConfig } from "@/site.config";
import { toLocalDigits } from "./numbers";

export function getFormattedDate(
	date: Date | undefined,
	options?: Intl.DateTimeFormatOptions,
	targetLang: SiteLang = lang,
): string {
	if (date === undefined) {
		return targetLang === "en" ? "Invalid Date" : "تاریخ نامعتبر";
	}

	const locale = targetLang === "en" ? "en-US" : "fa-IR-u-ca-persian";

	return new Intl.DateTimeFormat(locale, {
		...(siteConfig.date.options as Intl.DateTimeFormatOptions),
		...options,
	}).format(date);
}

export function formatLocalDate(
	date: Date,
	style: "short" | "long" = "short",
	targetLang: SiteLang = lang,
): string {
	const locale = targetLang === "en" ? "en-US" : "fa-IR-u-ca-persian";
	const formatted = new Intl.DateTimeFormat(locale, {
		year: "numeric",
		month: style === "short" ? "short" : "long",
		day: "numeric",
	}).format(date);
	return toLocalDigits(formatted, targetLang);
}

export function collectionDateSort(
	a: CollectionEntry<"properties">,
	b: CollectionEntry<"properties">,
) {
	return b.data.publishDate.getTime() - a.data.publishDate.getTime();
}
