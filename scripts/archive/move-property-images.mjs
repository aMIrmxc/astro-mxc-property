#!/usr/bin/env node
/**
 * scripts/move-property-images.mjs
 *
 * انتقال تصاویر املاک از src/assets/image/properties/<id>/... به content/properties/<id>/
 * و بازنویسی خودکار آدرس‌ها در index.md (فرانت‌متر + بدنه مارک‌داون)
 *
 * اجرا از ریشه پروژه:
 *   node scripts/move-property-images.mjs            # پیش‌نمایش (dry-run، بدون هیچ تغییر)
 *   node scripts/move-property-images.mjs --apply    # اجرای واقعی
 *   node scripts/move-property-images.mjs --apply --root /path/to/project
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// ! مسیر مبدأ تصاویر (نسبت به ریشه پروژه)
const SRC_ROOT = path.join("src", "assets", "image", "properties");
// ! مسیر مقصد (کالکشن املاک)
const DEST_ROOT = path.join("content", "properties");
// ! برای قرارگیری عکس‌ها در ساب‌فولدر، این مقدار را "images" بگذارید (پیش‌فرض: کنار index.md)
const TARGET_SUBDIR = "";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg", ".tif", ".tiff"]);
const TEXT_EXTS = new Set([".md", ".mdx", ".json", ".yml", ".yaml"]);

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
	console.log(`Usage:
  node scripts/move-property-images.mjs [--apply] [--root <path>]

  --apply   اجرای واقعی (بدون این فلگ فقط پیش‌نمایش نمایش داده می‌شود)
  --root    ریشه پروژه (پیش‌فرض: پوشه جاری)`);
	process.exit(0);
}

const APPLY = args.includes("--apply");
const rootIdx = args.indexOf("--root");
const ROOT = rootIdx !== -1 && args[rootIdx + 1] ? path.resolve(args[rootIdx + 1]) : process.cwd();

const srcRoot = path.join(ROOT, SRC_ROOT);
const destRoot = path.join(ROOT, DEST_ROOT);

// ---------- توابع کمکی ----------

function collectFiles(dir, exts) {
	const out = [];
	if (!fs.existsSync(dir)) return out;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) out.push(...collectFiles(full, exts));
		else if (exts.has(path.extname(entry.name).toLowerCase())) out.push(full);
	}
	return out;
}

function sha1(file) {
	return crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex");
}

function moveFile(from, to) {
	fs.mkdirSync(path.dirname(to), { recursive: true });
	try {
		fs.renameSync(from, to);
	} catch (err) {
		// ! پشتیبانی از انتقال بین درایو/پارتیشن‌های مختلف
		if (err.code === "EXDEV") {
			fs.copyFileSync(from, to);
			fs.unlinkSync(from);
		} else throw err;
	}
}

function removeEmptyDirs(dir) {
	if (!fs.existsSync(dir)) return;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.isDirectory()) removeEmptyDirs(path.join(dir, entry.name));
	}
	if (fs.readdirSync(dir).length === 0) fs.rmdirSync(dir);
}

// ! تعیین نام مقصد با مدیریت تداخل: هم‌نامِ یکسان → حذف مبدأ، هم‌نامِ متفاوت → تغییر نام
function resolveDestination(targetDir, filename, srcFile, planned) {
	let finalName = filename;
	let destPath = path.join(targetDir, finalName);

	if (!fs.existsSync(destPath) && !planned.has(destPath)) {
		planned.add(destPath);
		return { finalName, destPath, status: "ok" };
	}

	if (fs.existsSync(destPath) && sha1(srcFile) === sha1(destPath)) {
		return { finalName, destPath, status: "duplicate" };
	}

	const { name, ext } = path.parse(filename);
	let i = 1;
	do {
		finalName = `${name}-${i}${ext}`;
		destPath = path.join(targetDir, finalName);
		i++;
	} while (fs.existsSync(destPath) || planned.has(destPath));

	planned.add(destPath);
	return { finalName, destPath, status: "renamed" };
}

function yamlQuote(value) {
	return `'${value.replace(/'/g, "''")}'`;
}

function buildImagesItems(refs, eol) {
	return refs.map((ref) => `  - ${yamlQuote(ref)}`).join(eol);
}

// ! بازنویسی آدرس‌های قدیمی و تضمین وجود لیست images در فرانت‌متر
function updateMarkdown(mdPath, id, mappings) {
	const original = fs.readFileSync(mdPath, "utf8");
	const eol = original.includes("\r\n") ? "\r\n" : "\n";
	let raw = original;
	let replacedCount = 0;

	for (const m of mappings) {
		const oldPaths = [
			`@/assets/image/properties/${id}/${m.relFromProp}`,
			`~/assets/image/properties/${id}/${m.relFromProp}`,
			`/src/assets/image/properties/${id}/${m.relFromProp}`,
			`src/assets/image/properties/${id}/${m.relFromProp}`,
		];
		for (const old of oldPaths) {
			const hits = raw.split(old).length - 1;
			if (hits > 0) {
				raw = raw.split(old).join(m.newRef);
				replacedCount += hits;
			}
		}
	}

	const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (fmMatch) {
		let fm = fmMatch[1];
		const items = buildImagesItems(
			mappings.map((m) => m.newRef),
			eol,
		);
		const imagesKeyRe = /^images:[ \t]*(.*)$/m;
		const keyExec = imagesKeyRe.exec(fm);

		if (!keyExec) {
			// ! اگر کلید images اصلاً وجود ندارد، با تمام تصاویر منتقل‌شده ساخته می‌شود
			fm = fm.replace(/\s*$/, "") + eol + "images:" + eol + items;
		} else {
			const inline = keyExec[1].trim();
			const keyLineEnd = keyExec.index + keyExec[0].length;
			const hasItems = /^\r?\n[ \t]*-/.test(fm.slice(keyLineEnd));
			if (!hasItems && (inline === "" || inline === "[]")) {
				if (inline === "[]") {
					fm = fm.replace(imagesKeyRe, `images:${eol}${items}`);
				} else {
					fm = fm.slice(0, keyLineEnd) + eol + items + fm.slice(keyLineEnd);
				}
			}
		}

		raw = `---${eol}${fm}${eol}---` + raw.slice(fmMatch[0].length);
	}

	const unreferenced = mappings.filter((m) => !raw.includes(m.newRef));
	const changed = raw !== original;
	if (changed && APPLY) fs.writeFileSync(mdPath, raw, "utf8");

	return { changed, replacedCount, unreferenced, hasFrontmatter: Boolean(fmMatch) };
}

// ---------- اجرای اصلی ----------

console.log(APPLY ? "🚀 حالت اجرای واقعی (--apply)" : "🔎 حالت پیش‌نمایش (dry-run) — هیچ فایلی تغییر نمی‌کند");
console.log(`📁 مبدأ: ${srcRoot}`);
console.log(`📁 مقصد: ${destRoot}\n`);

if (!fs.existsSync(srcRoot)) {
	console.error(`❌ پوشه مبدأ پیدا نشد: ${srcRoot}`);
	process.exit(1);
}
if (!fs.existsSync(destRoot)) {
	console.error(`❌ پوشه کالکشن املاک پیدا نشد: ${destRoot}`);
	process.exit(1);
}

const propertyDirs = fs
	.readdirSync(srcRoot, { withFileTypes: true })
	.filter((d) => d.isDirectory())
	.map((d) => d.name)
	.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const warnings = [];
let totalMoved = 0;
let totalDuplicates = 0;
let totalUpdatedMd = 0;
let processedProps = 0;

for (const id of propertyDirs) {
	const srcPropDir = path.join(srcRoot, id);
	const destPropDir = path.join(destRoot, id);

	const images = collectFiles(srcPropDir, IMAGE_EXTS).sort((a, b) =>
		path
			.relative(srcPropDir, a)
			.localeCompare(path.relative(srcPropDir, b), undefined, { numeric: true, sensitivity: "base" }),
	);
	if (images.length === 0) continue;

	const mdPath = ["index.md", "index.mdx"]
		.map((f) => path.join(destPropDir, f))
		.find((p) => fs.existsSync(p));

	if (!mdPath) {
		warnings.push(`⚠️ «${id}»: فایل index.md در content/properties/${id} پیدا نشد؛ تصاویر منتقل نشدند.`);
		continue;
	}

	processedProps++;
	const targetDir = TARGET_SUBDIR ? path.join(destPropDir, TARGET_SUBDIR) : destPropDir;
	const planned = new Set();

	const mappings = images.map((srcFile) => {
		const relFromProp = path.relative(srcPropDir, srcFile).split(path.sep).join("/");
		const { finalName, destPath, status } = resolveDestination(
			targetDir,
			path.basename(srcFile),
			srcFile,
			planned,
		);
		const newRef = `./${TARGET_SUBDIR ? `${TARGET_SUBDIR}/` : ""}${finalName}`;
		return { srcFile, destPath, relFromProp, newRef, status, finalName };
	});

	// ! ابتدا انتقال فایل‌ها، سپس بازنویسی index.md تا در صورت خطا آدرس‌ها خراب نشوند
	if (APPLY) {
		for (const m of mappings) {
			if (m.status === "duplicate") fs.unlinkSync(m.srcFile);
			else moveFile(m.srcFile, m.destPath);
		}
	}

	const { changed, replacedCount, unreferenced, hasFrontmatter } = updateMarkdown(mdPath, id, mappings);

	const movedHere = mappings.filter((m) => m.status !== "duplicate").length;
	totalMoved += movedHere;
	totalDuplicates += mappings.length - movedHere;
	if (changed) totalUpdatedMd++;

	console.log(
		`📦 ${id}: ${mappings.length} تصویر | ${replacedCount} آدرس بازنویسی شد${changed ? " | index.md بروزرسانی شد" : ""}`,
	);

	for (const m of mappings) {
		if (m.status === "renamed") console.log(`   ✏️ تداخل نام: ${m.relFromProp} → ${m.finalName}`);
		if (m.status === "duplicate") console.log(`   ♻️ تکراری (مبدأ حذف می‌شود): ${m.relFromProp}`);
	}
	for (const m of unreferenced) {
		warnings.push(
			`⚠️ «${id}»: فایل ${m.finalName} منتقل ${APPLY ? "شد" : "خواهد شد"} ولی در index.md ارجاعی به آن نیست.`,
		);
	}
	if (!hasFrontmatter) warnings.push(`⚠️ «${id}»: فرانت‌متر در ${path.relative(ROOT, mdPath)} پیدا نشد.`);

	// ! پاکسازی پوشه‌های خالی مبدأ (images/ و خود پوشه ملک)
	if (APPLY) removeEmptyDirs(srcPropDir);
}

// ! بررسی نهایی ارجاع‌های قدیمیِ جا‌مانده در content و data
if (APPLY) {
	for (const dir of [path.join(ROOT, "content"), path.join(ROOT, "data")]) {
		for (const file of collectFiles(dir, TEXT_EXTS)) {
			if (fs.readFileSync(file, "utf8").includes("assets/image/properties")) {
				warnings.push(`⚠️ ارجاع قدیمی باقی‌مانده در: ${path.relative(ROOT, file)}`);
			}
		}
	}
}

console.log("\n📊 خلاصه:");
console.log(`   املاک پردازش‌شده: ${processedProps}`);
console.log(
	`   تصاویر: ${totalMoved} ${APPLY ? "منتقل شد" : "منتقل خواهد شد"}${totalDuplicates ? ` (+${totalDuplicates} تکراری)` : ""}`,
);
console.log(`   فایل‌های index.md بروزرسانی‌شده: ${totalUpdatedMd}`);

if (warnings.length > 0) {
	console.log("\n⚠️ هشدارها:");
	for (const w of warnings) console.log(`   ${w}`);
}

if (!APPLY) console.log("\n💡 برای اجرای واقعی: node scripts/move-property-images.mjs --apply");
console.log("\n✅ پایان.");