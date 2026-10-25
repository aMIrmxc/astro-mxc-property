import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ! تعداد پیش‌فرض آیتم‌ها برای ساخت (می‌توانید تغییر دهید یا در ترمینال پاس دهید: node script.js 3)
const DEFAULT_COUNT = 1;

// ! تابع تولید شناسه بر اساس ثانیه + ۲ کاراکتر تصادفی
function generatePropertyId() {
	const timePart = Math.floor(Date.now() / 1000).toString(36);
	const randomPart = Math.random().toString(36).substring(2, 4);
	return "p" + timePart + randomPart;
}

function findProjectRoot(startDir) {
	let currentDir = startDir;

	while (true) {
		const targetContent = path.join(currentDir, "content", "properties");
		if (fs.existsSync(targetContent)) {
			return currentDir;
		}

		const parentDir = path.dirname(currentDir);
		if (parentDir === currentDir) {
			return null;
		}
		currentDir = parentDir;
	}
}

async function main() {
	const currentFileDir = path.dirname(fileURLToPath(import.meta.url));

	let projectRoot = findProjectRoot(currentFileDir);
	if (!projectRoot) {
		projectRoot = findProjectRoot(process.cwd());
	}

	if (!projectRoot) {
		console.error("❌ خطا: پوشه content/properties پیدا نشد!");
		process.exit(1);
	}

	const cliCount = Number.parseInt(process.argv[2], 10);
	const count = !Number.isNaN(cliCount) && cliCount > 0 ? cliCount : DEFAULT_COUNT;

	console.log(`📁 ریشه پروژه: ${projectRoot}`);
	console.log(`🚀 در حال ساخت ${count} ملک...\n`);

	for (let i = 0; i < count; i++) {
		let folderName = "";
		let contentPropDir = "";

		do {
			folderName = generatePropertyId();
			contentPropDir = path.join(projectRoot, "content", "properties", folderName);
		} while (fs.existsSync(contentPropDir));

		const assetImagesDir = path.join(
			projectRoot,
			"src",
			"assets",
			"image",
			"properties",
			folderName,
			"images"
		);

		// ۱. ساخت پوشه ملک و ایجاد فایل خالی index.md
		fs.mkdirSync(contentPropDir, { recursive: true });
		fs.writeFileSync(path.join(contentPropDir, "index.md"), "");

		// ۲. ساخت پوشه متناظر در assets
		fs.mkdirSync(assetImagesDir, { recursive: true });

		console.log(`✔️ [${i + 1}/${count}] ساخته شد: ${folderName}`);
		console.log(`   ├─ ${path.relative(projectRoot, contentPropDir)}/index.md`);
		console.log(`   └─ ${path.relative(projectRoot, assetImagesDir)}`);
	}

	console.log("\n✨ تمام شد!");
}

main().catch(console.error);