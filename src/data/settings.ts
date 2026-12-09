import { siteConfig } from "@/site.config";
import type { SiteCurrency, SiteLang } from "@/types";

export type { SiteCurrency, SiteLang } from "@/types";

const cfg = siteConfig;

// دامنه خالص (بدون پروتوکل/اسلش انتهایی)؛ برای فایل دست‌ساز هم دفاعی نرمال می‌کنیم
const rawDomain = String(cfg.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "")
	.toLowerCase();

// اولویت با siteUrl است (شامل fallback workers.dev برای مشتریان بدون دامنه)
const rawSiteUrl = String(cfg.siteUrl ?? "")
	.trim()
	.replace(/\/+$/, "");

const resolvedSiteUrl = rawSiteUrl
	? /^https?:\/\//.test(rawSiteUrl)
		? rawSiteUrl
		: `https://${rawSiteUrl}`
	: rawDomain
		? `https://${rawDomain}`
		: "";

if (!resolvedSiteUrl) {
	console.warn(
		"⚠️ [settings] siteUrl خالی است: نه domain ثبت شده و نه fallback workers.dev (WORKERS_SUBDOMAIN). sitemap/robots/canonical بدون آدرس مطلق درست کار نمی‌کنند.",
	);
}

const resolvedMaxProperties = cfg.maxAllowedProperties ?? cfg.maxProperties;

const rawLang = String(cfg.lang ?? "fa")
	.trim()
	.toLowerCase();
export const lang: SiteLang = rawLang === "en" ? "en" : "fa";
export const isRtl = lang === "fa";
export const dir: "rtl" | "ltr" = isRtl ? "rtl" : "ltr";

const rawCurrency = String(cfg.currency ?? "")
	.trim()
	.toLowerCase();
export const currency: SiteCurrency = rawCurrency === "dollar" ? "dollar" : "toman";
export const isDollar = currency === "dollar";
/** برچسب نمایشی واحد پول */
export const currencyLabel = isDollar ? "$" : "تومان";

export const domain = rawDomain;
export const siteUrl = resolvedSiteUrl;
export const workerName = String(cfg.workerName ?? "")
	.trim()
	.toLowerCase();
export const repo = String(cfg.repo ?? "").trim();
export const noindexPaths = Array.isArray(cfg.noindexPaths) ? cfg.noindexPaths : [];
export const maxProperties = resolvedMaxProperties;
export const maxAllowedProperties = resolvedMaxProperties;

export default cfg;
