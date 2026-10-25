import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// ! تعداد پیش‌فرض آیتم‌ها برای ساخت (می‌توانید تغییر دهید یا در ترمینال پاس دهید: node script.js 3)
const DEFAULT_COUNT = 1;

// ! تابع تولید شناسه بر اساس ثانیه + ۲ کاراکتر تصادفی
function generatePropertyId() {
	const timePart = Math.floor(Date.now() / 1000).toString(36);
	const randomPart = Math.random().toString(36).substring(2, 4);
	return randomPart + timePart;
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

	// فرمت‌های مجاز تصویر
	const VALID_IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);

	// بررسی وجود تصاویر در پوشه جاری اسکریپت و مرتب‌سازی بر اساس حروف و اعداد کوچک‌تر به بزرگ‌تر
	const foundImages = fs
		.readdirSync(currentFileDir, { withFileTypes: true })
		.filter((item) => item.isFile() && VALID_IMAGE_EXTS.has(path.extname(item.name).toLowerCase()))
		.map((item) => item.name)
		.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));

	const hasImages = foundImages.length > 0;

	// در صورتی که عکس وجود داشته باشد مقدار DEFAULT_COUNT نادیده گرفته شده و فقط ۱ ملک ساخته می‌شود
	const cliCount = Number.parseInt(process.argv[2], 10);
	const count = hasImages
		? 1
		: !Number.isNaN(cliCount) && cliCount > 0
			? cliCount
			: DEFAULT_COUNT;

	console.log(`📁 ریشه پروژه: ${projectRoot}`);
	if (hasImages) {
		console.log(`📸 تعداد ${foundImages.length} تصویر یافت شد. تعداد ساخت ملک روی 1 تنظیم شد.`);
	}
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

		// ۱. ساخت پوشه ملک و پوشه مقصد تصاویر در assets
		fs.mkdirSync(contentPropDir, { recursive: true });
		fs.mkdirSync(assetImagesDir, { recursive: true });

		let indexContent = "";

		// ۲. انتقال تصاویر و تغییر نام به ترتیب 0، 1، 2 و... و تولید ساختار فرانت‌متر
		if (hasImages) {
			const yamlImages = [];

			foundImages.forEach((imgName, index) => {
				const ext = path.extname(imgName).toLowerCase();
				const newFileName = `${index}${ext}`;
				const srcPath = path.join(currentFileDir, imgName);
				const destPath = path.join(assetImagesDir, newFileName);

				// انتقال و تغییر نام فایل
				fs.renameSync(srcPath, destPath);

				yamlImages.push(`  - '@/assets/image/properties/${folderName}/images/${newFileName}'`);
			});

			indexContent = `---\nimages:\n${yamlImages.join("\n")}\n---\n`;
		}

		// ۳. ذخیره فایل index.md
		fs.writeFileSync(path.join(contentPropDir, "index.md"), indexContent);

		console.log(`✔️ [${i + 1}/${count}] ساخته شد: ${folderName}`);
		console.log(`   ├─ ${path.relative(projectRoot, contentPropDir)}/index.md`);
		console.log(`   └─ ${path.relative(projectRoot, assetImagesDir)}`);
		if (hasImages) {
			console.log(`   └─ 📦 تعداد ${foundImages.length} عکس منتقل و شماره‌گذاری شد.`);
		}
	}

	console.log("\n✨ تمام شد!");
}

main().catch(console.error);