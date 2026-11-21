import clientConfig from "../../client.config.json";

const cfg = clientConfig as {
	repo?: string;
	domain?: string;
	noindexPaths?: string[];
	maxAllowedProperties?: number;
	maxProperties?: number;
};

const rawDomain = String(cfg.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "");

const resolvedMaxProperties =
	cfg.maxAllowedProperties ?? cfg.maxProperties;

export const domain = rawDomain;
export const siteUrl = rawDomain ? `https://${rawDomain}` : "";
export const repo = String(cfg.repo ?? "").trim();
export const noindexPaths = Array.isArray(cfg.noindexPaths) ? cfg.noindexPaths : [];
export const maxProperties = resolvedMaxProperties;
export const maxAllowedProperties = resolvedMaxProperties;

export default clientConfig;