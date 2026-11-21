import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const configPath = path.join(rootDir, "client.config.json");
const distDir = path.join(rootDir, "dist");
const cnamePath = path.join(distDir, "CNAME");
const adminConfigPath = path.join(distDir, "admin", "config.yml");

if (!fs.existsSync(configPath)) {
	console.warn("⚠️ فایل client.config.json در ریشه پروژه یافت نشد.");
	process.exit(0);
}

const config = JSON.parse(fs.readFileSync(configPath, "utf-8"));

// ۱. ساخت فایل dist/CNAME فقط برای دامنه‌های اختصاصی (نه آدرس‌های پیش‌فرض workers.dev)
const domain = String(config.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "");

if (domain && !domain.endsWith(".workers.dev")) {
	fs.mkdirSync(distDir, { recursive: true });
	fs.writeFileSync(cnamePath, `${domain}\n`, "utf-8");
	console.log(`✅ dist/CNAME generated: ${domain}`);
} else if (domain) {
	console.log(`ℹ️ دامنه آزمایشی ${domain} است؛ dist/CNAME ساخته نشد.`);
} else {
	console.warn("⚠️ فیلد domain در client.config.json خالی است؛ dist/CNAME ساخته نشد.");
}

// ۲. جایگزینی repo در dist/admin/config.yml
const repo = String(config.repo ?? "").trim();

if (!repo) {
	console.warn("⚠️ فیلد repo در client.config.json خالی است؛ dist/admin/config.yml تغییر نکرد.");
} else if (!repo.includes("/")) {
	console.warn(`⚠️ فرمت repo نامعتبر است ("${repo}"). فرمت صحیح: owner/repo`);
} else if (fs.existsSync(adminConfigPath)) {
	const rawConfig = fs.readFileSync(adminConfigPath, "utf-8");
	const backendRepoRegex =
		/(^backend:\r?\n(?:[ \t]+.*\r?\n)*?[ \t]+repo:[ \t]*)([^#\r\n]*?)([ \t]*(?:#[^\r\n]*)?)$/m;

	if (backendRepoRegex.test(rawConfig)) {
		const updatedConfig = rawConfig.replace(backendRepoRegex, `$1${repo}$3`);
		fs.writeFileSync(adminConfigPath, updatedConfig, "utf-8");
		console.log(`✅ dist/admin/config.yml repo updated: ${repo}`);
	} else {
		console.warn("⚠️ کلید backend.repo در dist/admin/config.yml پیدا نشد.");
	}
} else {
	console.warn("⚠️ فایل dist/admin/config.yml یافت نشد.");
}