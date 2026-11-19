import settings from "../../data/settings.json";

const rawDomain = (settings.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "");

export const domain = rawDomain;
export const siteUrl = rawDomain ? `https://${rawDomain}` : "";
export const repo = (settings.repo ?? "").trim();
export const noindexPaths = settings.noindexPaths ?? [];
export const maxAllowedProperties = settings.mAP;

export default settings;