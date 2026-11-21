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

const list = Array.isArray(rawData)
	? rawData
	: rawData.clientConfigs || rawData.clients || rawData.tenants;

if (!Array.isArray(list)) {
	console.error(`❌ ساختار ${configFilePath} باید آرایه یا دارای کلید clientConfigs باشد.`);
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

const resolvedDomain = String(matched.domain ?? "").trim();
const resolvedMax =
	matched.maxAllowedProperties ?? matched.maxProperties ?? matched.mAP;

const normalizedConfig = {
	...matched,
	repo: matched.repo.trim(),
	domain: resolvedDomain,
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
	`✅ تنظیمات اختصاصی "${normalizedConfig.repo}" از property-client-configs (دامنه: ${normalizedConfig.domain || "نامشخص"}) اعمال شد.`,
);