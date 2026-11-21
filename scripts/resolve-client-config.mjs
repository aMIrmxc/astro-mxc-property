import fs from "node:fs";
import path from "node:path";

function getArg(flag) {
	const index = process.argv.indexOf(flag);
	if (index !== -1 && process.argv[index + 1]) {
		return process.argv[index + 1];
	}
	return undefined;
}

const configsDir =
	getArg("--configs-dir") ||
	getArg("--tenants-dir") ||
	process.env.CLIENT_CONFIGS_DIR ||
	process.env.TENANTS_DIR;

const targetRepo = (
	getArg("--repo") ||
	process.env.CLIENT_REPO ||
	process.env.TENANT_REPO ||
	""
).trim();

const outPath = getArg("--out") || path.resolve(process.cwd(), "client.config.json");

const workerNameArg = (getArg("--worker-name") || process.env.CF_WORKER || "")
	.trim()
	.toLowerCase();

// ساب‌دامین workers.dev اکانت (بدون پسوند workers.dev) برای مشتریان بدون دامنه
const workersSubdomain = (getArg("--workers-subdomain") || process.env.WORKERS_SUBDOMAIN || "")
	.trim()
	.toLowerCase()
	.replace(/^https?:\/\//, "")
	.replace(/\.workers\.dev\/?$/, "")
	.replace(/\/+$/, "");

if (!configsDir) {
	console.error(
		"❌ مسیر ریپوی تنظیمات مشتریان (property-client-configs / --configs-dir) مشخص نشده است.",
	);
	process.exit(1);
}

if (!targetRepo) {
	console.error("❌ شناسه ریپوی مشتری (CLIENT_REPO / TENANT_REPO یا --repo) مشخص نشده است.");
	process.exit(1);
}

const candidateFiles = [
	process.env.CLIENT_CONFIGS_FILE,
	process.env.TENANTS_CONFIG_FILE,
	"clientConfigs.json",
	"client-configs.json",
	"configs.json",
	"tenants.json",
	"clients.json",
	"config.json",
].filter(Boolean);

const configFilePath = candidateFiles
	.map((file) => path.resolve(configsDir, file))
	.find((fullPath) => fs.existsSync(fullPath));

if (!configFilePath) {
	console.error(
		`❌ هیچ فایل تنظیماتی در ${configsDir} (property-client-configs) یافت نشد. فایل‌های بررسی‌شده: ${candidateFiles.join(", ")}`,
	);
	process.exit(1);
}

let rawData;
try {
	rawData = JSON.parse(fs.readFileSync(configFilePath, "utf8"));
} catch (error) {
	console.error(`❌ خطا در خواندن JSON فایل ${configFilePath}:`, error.message);
	process.exit(1);
}

let list;
if (Array.isArray(rawData)) {
	list = rawData;
} else if (rawData && typeof rawData === "object") {
	if (Array.isArray(rawData.clientConfigs)) {
		list = rawData.clientConfigs;
	} else if (Array.isArray(rawData.clients)) {
		list = rawData.clients;
	} else if (Array.isArray(rawData.tenants)) {
		list = rawData.tenants;
	} else {
		list = Object.entries(rawData).map(([key, val]) =>
			val && typeof val === "object" ? { repo: val.repo || key, ...val } : null,
		);
	}
}

if (!Array.isArray(list)) {
	console.error(
		`❌ ساختار ${configFilePath} باید آرایه، دارای کلید clientConfigs/clients/tenants، یا object-map باشد.`,
	);
	process.exit(1);
}

const matched = list.find(
	(item) =>
		item &&
		typeof item.repo === "string" &&
		item.repo.trim().toLowerCase() === targetRepo.toLowerCase(),
);

if (!matched) {
	console.error(
		`❌ هیچ تنظیماتی برای ریپوی "${targetRepo}" در ${path.basename(configFilePath)} (property-client-configs) ثبت نشده است.`,
	);
	process.exit(1);
}

if (matched.disabled) {
	console.error(`❌ مشتری "${targetRepo}" در تنظیمات غیرفعال (disabled) است.`);
	process.exit(1);
}

const resolvedDomain = String(matched.domain ?? matched.domin ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "")
	.toLowerCase();

const fallbackWorker = matched.repo
	.trim()
	.split("/")
	.pop()
	.toLowerCase()
	.replace(/[^a-z0-9-]+/g, "-")
	.replace(/^-+|-+$/g, "")
	.slice(0, 63)
	.replace(/-+$/g, "");

const workerName =
	workerNameArg ||
	String(matched.cfWorker || matched.cfProject || fallbackWorker).trim().toLowerCase();

const siteUrl = resolvedDomain
	? `https://${resolvedDomain}`
	: workerName && workersSubdomain
		? `https://${workerName}.${workersSubdomain}.workers.dev`
		: "";

if (!siteUrl) {
	console.warn(
		"⚠️ siteUrl خالی است: نه domain ثبت شده و نه WORKERS_SUBDOMAIN/--workers-subdomain برای آدرس workers.dev.",
	);
}

const resolvedMax =
	matched.maxAllowedProperties ?? matched.maxProperties ?? matched.mAP;

const normalizedConfig = {
	...matched,
	repo: matched.repo.trim(),
	domain: resolvedDomain,
	workerName,
	siteUrl,
	noindexPaths: Array.isArray(matched.noindexPaths) ? matched.noindexPaths : [],
	...(resolvedMax !== undefined
		? { maxAllowedProperties: resolvedMax, maxProperties: resolvedMax }
		: {}),
};

delete normalizedConfig.domin;
delete normalizedConfig.mAP;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, `${JSON.stringify(normalizedConfig, null, 2)}\n`, "utf8");

console.log(
	`✅ تنظیمات اختصاصی "${normalizedConfig.repo}" از property-client-configs اعمال شد (دامنه: ${normalizedConfig.domain || "نامشخص"} | siteUrl: ${siteUrl || "خالی"}).`,
);