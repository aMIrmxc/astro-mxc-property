import clientConfig from "../../config.jsonc";

export type SiteLang = "fa" | "en";

const cfg = clientConfig as {
	repo?: string;
	domain?: string;
	workerName?: string;
	siteUrl?: string;
	lang?: string;
	currency?: string;
	noindexPaths?: string[];
	maxAllowedProperties?: number;
	maxProperties?: number;
};

// دامنه خالص (بدون پروتوکل/اسلش انتهایی)؛ resolver نرمال کرده اما برای فایل دست‌سازِ dev هم دفاعی نرمال می‌کنیم
const rawDomain = String(cfg.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "")
	.toLowerCase();

// اولویت با siteUrl تولیدشده توسط resolve-client-config است (شامل fallback workers.dev برای مشتریان بدون دامنه)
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

const rawCurrency = String(cfg.currency ?? "").trim();
export const currency = rawCurrency || (lang === "fa" ? "تومان" : "$");

export const domain = rawDomain;
export const siteUrl = resolvedSiteUrl;
export const workerName = String(cfg.workerName ?? "")
	.trim()
	.toLowerCase();
export const repo = String(cfg.repo ?? "").trim();
export const noindexPaths = Array.isArray(cfg.noindexPaths) ? cfg.noindexPaths : [];
export const maxProperties = resolvedMaxProperties;
export const maxAllowedProperties = resolvedMaxProperties;

export default clientConfig;
