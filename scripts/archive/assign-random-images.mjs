#!/usr/bin/env node
/**
 * scripts/assign-random-images.mjs
 *
 * اختصاص یک تصویر رندوم از پوشه ./img به آگهی‌ها:
 *   - تصاویر قبلی (فایل‌ها + ارجاع‌های فرانت‌متر و بدنه) پاک می‌شوند
 *   - آگهی‌های propertyType: villa و propertyType: commercial کاملاً دست‌نخورده می‌مانند
 *
 * اجرا از ریشه پروژه:
 *   node scripts/assign-random-images.mjs            # پیش‌نمایش (dry-run)
 *   node scripts/assign-random-images.mjs --apply    # اجرای واقعی
 *   node scripts/assign-random-images.mjs --apply --img ./img --root /path/to/project
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

// ! پوشه پیش‌فرض تصاویر رندوم
const DEFAULT_IMG_DIR = "img";
// ! ریشه کالکشن املاک
const PROPERTIES_ROOT = path.join("content", "properties");
// ! این نوع ملک‌ها هرگز پردازش نمی‌شوند
const EXCLUDED_TYPES = new Set(["villa", "commercial"]);
// ! نام فایل تصویر جدید (پسوند از فایل منبع گرفته می‌شود)
const NEW_IMAGE_BASENAME = "0";

const IMAGE_EXTS = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".svg", ".tif", ".tiff"]);

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
	console.log(`Usage:
  node scripts/assign-random-images.mjs [--apply] [--img <dir>] [--root <path>]

  --apply   اجرای واقعی (بدون این فلگ فقط پیش‌نمایش)
  --img     پوشه تصاویر منبع (پیش‌فرض: ./img)
  --root    ریشه پروژه (پیش‌فرض: پوشه جاری)`);
	process.exit(0);
}

function argValue(name, fallback) {
	const i = args.indexOf(name);
	return i !== -1 && args[i + 1] ? args[i + 1] : fallback;
}

const APPLY = args.includes("--apply");
const ROOT = path.resolve(argValue("--root", process.cwd()));
const imgDir = path.resolve(ROOT, argValue("--img", DEFAULT_IMG_DIR));
const propertiesRoot = path.join(ROOT, PROPERTIES_ROOT);

// ---------- توابع کمکی ----------

function collectImages(dir) {
	const out = [];
	if (!fs.existsSync(dir)) return out;
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) out.push(...collectImages(full));
		else if (IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) out.push(full);
	}
	return out;
}

function sha1(file) {
	return crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex");
}

function shuffle(arr) {
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

function isInside(child, parent) {
	const rel = path.relative(parent, child);
	return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

function unquote(value) {
	return value
		.trim()
		.replace(/^['"]/, "")
		.replace(/['"]$/, "")
		.trim();
}

function splitFrontmatter(raw) {
	const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!m) return null;
	return { fm: m[1], body: raw.slice(m[0].length) };
}

function getPropertyType(fm) {
	const m = fm.match(/^propertyType:[ \t]*(.*)$/m);
	if (!m) return null;
	return unquote(m[1].replace(/#.*$/, ""));
}

// ! خواندن لیست images و محدوده خطوط آن (برای جایگزینی تمیز کل بلوک)
function readImageRefs(fm, eol) {
	const lines = fm.split(eol);
	const start = lines.findIndex((l) => /^images:/.test(l));
	if (start === -1) return { refs: [], start: -1, end: -1 };

	const inline = lines[start].slice("images:".length).trim();
	const refs = [];
	let end = start + 1;

	if (inline.startsWith("[")) {
		let text = inline;
		while (!text.includes("]") && end < lines.length) {
			text += ` ${lines[end].trim()}`;
			end++;
		}
		refs.push(
			...text
				.replace(/^\[/, "")
				.replace(/\].*$/, "")
				.split(",")
				.map((s) => unquote(s))
				.filter(Boolean),
		);
	} else {
		while (end < lines.length && /^[ \t]+\S/.test(lines[end])) {
			const line = lines[end].trim();
			if (line.startsWith("- ")) refs.push(unquote(line.slice(2)));
			end++;
		}
	}

	return { refs, start, end };
}

function setImagesBlock(fm, newRef, eol) {
	const lines = fm.split(eol);
	const { start, end } = readImageRefs(fm, eol);
	const block = ["images:", `  - '${newRef.replace(/'/g, "''")}'`];

	if (start === -1) {
		while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();
		lines.push(...block);
	} else {
		lines.splice(start, end - start, ...block);
	}

	return lines.join(eol);
}

// ! فقط فایل‌های داخل پوشه خود آگهی یا پوشه assets اختصاصی همان آگهی قابل حذف‌اند
function resolveOldFile(ref, entryDir, id) {
	if (!ref) return null;
	if (/^https?:\/\//i.test(ref) || ref.startsWith("data:")) return null;

	const alias = ref.match(/^[@~]\/(.*)$/);
	if (alias) {
		const rel = alias[1];
		if (!rel.startsWith(`assets/image/properties/${id}/`)) return null;
		return path.join(ROOT, "src", rel);
	}

	if (ref.startsWith("/")) {
		if (ref.startsWith("/src/")) return path.join(ROOT, ref.slice(1));
		return null; // فایل‌های public ممکن است مشترک باشند
	}

	return path.resolve(entryDir, ref);
}

function removeEmptySubdirs(dir) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (!entry.isDirectory()) continue;
		const full = path.join(dir, entry.name);
		removeEmptySubdirs(full);
		if (fs.readdirSync(full).length === 0) fs.rmdirSync(full);
	}
}

// ---------- اجرای اصلی ----------

console.log(APPLY ? "🚀 حالت اجرای واقعی (--apply)" : "🔎 حالت پیش‌نمایش (dry-run) — هیچ فایلی تغییر نمی‌کند");
console.log(`🖼️ منبع تصاویر: ${imgDir}`);
console.log(`📁 کالکشن املاک: ${propertiesRoot}\n`);

if (!fs.existsSync(imgDir)) {
	console.error(`❌ پوشه تصاویر پیدا نشد: ${imgDir}`);
	process.exit(1);
}
if (!fs.existsSync(propertiesRoot)) {
	console.error(`❌ پوشه کالکشن املاک پیدا نشد: ${propertiesRoot}`);
	process.exit(1);
}

const pool = shuffle(collectImages(imgDir).sort());
if (pool.length === 0) {
	console.error(`❌ هیچ تصویری در ${imgDir} پیدا نشد.`);
	process.exit(1);
}
const poolHashes = new Map(pool.map((f) => [f, sha1(f)]));
let cursor = 0;

console.log(`🎲 ${pool.length} تصویر در استخر انتخاب (توزیع یکنواخت + رندوم)\n`);

const entries = [];
for (const dirent of fs.readdirSync(propertiesRoot, { withFileTypes: true })) {
	if (!dirent.isDirectory()) continue;
	const dir = path.join(propertiesRoot, dirent.name);
	const md = ["index.md", "index.mdx"].map((f) => path.join(dir, f)).find((p) => fs.existsSync(p));
	if (md) entries.push({ id: dirent.name, dir, md });
}
entries.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));

const warnings = [];
let processed = 0;
let skippedExcluded = 0;
let deletedTotal = 0;

for (const { id, dir, md } of entries) {
	const original = fs.readFileSync(md, "utf8");
	const eol = original.includes("\r\n") ? "\r\n" : "\n";
	const parts = splitFrontmatter(original);

	if (!parts) {
		warnings.push(`⚠️ «${id}»: فرانت‌متر پیدا نشد؛ رد شد.`);
		continue;
	}

	const type = getPropertyType(parts.fm);
	if (type && EXCLUDED_TYPES.has(type)) {
		skippedExcluded++;
		continue;
	}
	if (!type) {
		warnings.push(`⚠️ «${id}»: propertyType مشخص نیست؛ رد شد.`);
		continue;
	}

	const { refs } = readImageRefs(parts.fm, eol);
	const assetsDir = path.join(ROOT, "src", "assets", "image", "properties", id);
	const oldFiles = new Set();
	const oldHashes = new Set();

	for (const ref of refs) {
		const file = resolveOldFile(ref, dir, id);
		if (!file) {
			if (ref && !/^https?:\/\//i.test(ref)) {
				warnings.push(`⚠️ «${id}»: ارجاع «${ref}» فقط از متن حذف شد (فایل حذف نشد).`);
			}
			continue;
		}
		if (!isInside(file, dir) && !isInside(file, assetsDir)) {
			warnings.push(`⚠️ «${id}»: فایل خارج از پوشه آگهی حذف نشد: ${ref}`);
			continue;
		}
		if (!IMAGE_EXTS.has(path.extname(file).toLowerCase())) continue;
		if (!fs.existsSync(file)) continue;
		oldFiles.add(file);
		oldHashes.add(sha1(file));
	}

	// ! انتخاب رندوم با توزیع یکنواخت و ترجیحاً متفاوت از تصاویر قبلی همان آگهی
	let chosen = pool[cursor];
	let found = false;
	for (let k = 0; k < pool.length; k++) {
		const candidate = pool[(cursor + k) % pool.length];
		if (!oldHashes.has(poolHashes.get(candidate))) {
			chosen = candidate;
			cursor = (cursor + k + 1) % pool.length;
			found = true;
			break;
		}
	}
	if (!found) cursor = (cursor + 1) % pool.length;

	const newFileName = `${NEW_IMAGE_BASENAME}${path.extname(chosen).toLowerCase()}`;
	const newRef = `./${newFileName}`;
	const destPath = path.join(dir, newFileName);

	if (APPLY) {
		for (const file of oldFiles) fs.unlinkSync(file);
		fs.copyFileSync(chosen, destPath);
	}

	let body = parts.body;
	let bodyReplaced = 0;
	for (const ref of refs) {
		if (!ref || ref === newRef) continue;
		const hits = body.split(ref).length - 1;
		if (hits > 0) {
			body = body.split(ref).join(newRef);
			bodyReplaced += hits;
		}
	}

	const newFm = setImagesBlock(parts.fm, newRef, eol);
	const updated = `---${eol}${newFm}${eol}---${body}`;
	if (APPLY && updated !== original) fs.writeFileSync(md, updated, "utf8");
	if (APPLY) removeEmptySubdirs(dir);

	processed++;
	deletedTotal += oldFiles.size;

	console.log(
		`🏠 ${id}: ${oldFiles.size} تصویر قبلی ${APPLY ? "حذف شد" : "حذف خواهد شد"} → ${newFileName} (منبع: ${path.basename(chosen)})${bodyReplaced ? ` | ${bodyReplaced} ارجاع بدنه بازنویسی شد` : ""}`,
	);
}

console.log("\n📊 خلاصه:");
console.log(`   آگهی‌های پردازش‌شده: ${processed}`);
console.log(`   رد شده (villa/commercial): ${skippedExcluded}`);
console.log(`   تصاویر قبلی ${APPLY ? "حذف‌شده" : "قابل حذف"}: ${deletedTotal}`);

if (warnings.length > 0) {
	console.log("\n⚠️ هشدارها:");
	for (const w of warnings) console.log(`   ${w}`);
}

if (!APPLY) console.log("\n💡 برای اجرای واقعی: node scripts/assign-random-images.mjs --apply");
console.log("\n✅ پایان.");