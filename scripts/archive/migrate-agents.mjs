import fs from "node:fs";
import path from "node:path";

const AGENTS_JSON_PATH = path.resolve("data/agents.json");
const PROPERTIES_DIR = path.resolve("content/properties");

// ۱. خواندن فایل data/agents.json یا ایجاد ساختار اولیه
let agentsData = { agents: [] };
if (fs.existsSync(AGENTS_JSON_PATH)) {
	try {
		agentsData = JSON.parse(fs.readFileSync(AGENTS_JSON_PATH, "utf-8"));
		if (!Array.isArray(agentsData.agents)) agentsData.agents = [];
	} catch (e) {
		agentsData = { agents: [] };
	}
}

// تابعی برای ساخت شناسه یکتای تمیز انگلیسی
function generateAgentId(name, phone, telegram, bale) {
	// استفاده از نام کاربری پیام‌رسان اگر انگلیسی باشد
	const handle = (telegram || bale || "").trim().replace(/^@/, "");
	if (handle && /^[a-zA-Z0-9_-]+$/.test(handle)) {
		return handle.toLowerCase();
	}

	// استفاده از ۴ رقم آخر شماره همراه
	const cleanPhone = (phone || "").replace(/[^0-9]/g, "");
	if (cleanPhone.length >= 4) {
		return `agent_${cleanPhone.slice(-4)}`;
	}

	// در غیر این صورت ساخت شناسه بر اساس تعداد
	return `agent_${agentsData.agents.length + 1}`;
}

// تابعی برای پیمایش پوشه‌ها و یافتن تمام فایل‌های index.md
function getMarkdownFiles(dir) {
	let results = [];
	if (!fs.existsSync(dir)) return results;

	const list = fs.readdirSync(dir);
	for (const file of list) {
		const fullPath = path.join(dir, file);
		const stat = fs.statSync(fullPath);
		if (stat && stat.isDirectory()) {
			results = results.concat(getMarkdownFiles(fullPath));
		} else if (file.endsWith(".md") || file.endsWith(".mdx")) {
			results.push(fullPath);
		}
	}
	return results;
}

// ۲. پردازش تمام فایل‌های ملک
const files = getMarkdownFiles(PROPERTIES_DIR);
let updatedFilesCount = 0;
let newAgentsCount = 0;

console.log(`🔍 در حال بررسی ${files.length} فایل ملک...`);

for (const filePath of files) {
	let content = fs.readFileSync(filePath, "utf-8");

	// استخراج بلاک Frontmatter
	const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
	if (!fmMatch) continue;

	const frontmatter = fmMatch[1];

	// جستجوی فیلد چندخطی agent
	const agentBlockRegex = /^agent:\s*\r?\n((?:[ \t]+[^\r\n]*\r?\n?)+)/m;
	const match = frontmatter.match(agentBlockRegex);

	if (match) {
		const fullAgentBlock = match[0];
		const innerContent = match[1];

		// استخراج مقادیر فیلدها از داخل بلاک agent
		const extractVal = (key) => {
			const m = innerContent.match(new RegExp(`^[ \\t]*${key}:\\s*['"]?([^'\"\\r\\n]+)['"]?`, "m"));
			return m ? m[1].trim() : "";
		};

		const name = extractVal("name");
		const phone = extractVal("phone");
		const whatsapp = extractVal("whatsapp");
		const telegram = extractVal("telegram");
		const bale = extractVal("bale");

		if (name || phone) {
			// بررسی اینکه آیا مشاور قبلاً ثبت شده است یا خیر (بر اساس شماره یا نام)
			let existingAgent = agentsData.agents.find(
				(a) => (phone && a.phone === phone) || (name && a.name === name)
			);

			let agentId;

			if (existingAgent) {
				agentId = existingAgent.id;
			} else {
				// مشاور جدید: ایجاد شناسه یکتا
				let baseId = generateAgentId(name, phone, telegram, bale);
				agentId = baseId;
				let counter = 1;
				while (agentsData.agents.some((a) => a.id === agentId)) {
					agentId = `${baseId}_${counter++}`;
				}

				// اضافه به لیست مشاورین
				agentsData.agents.push({
					id: agentId,
					name: name || "مشاور املاک",
					phone: phone || "",
					telegram: telegram || "",
					bale: bale || "",
					whatsapp: whatsapp || "",
				});

				newAgentsCount++;
				console.log(`➕ مشاور جدید اضافه شد: ${name} (شناسه: ${agentId})`);
			}

			// جایگزینی بلاک آبجکت با فرمت جدید تک‌خطی (رشته)
			const updatedFrontmatter = frontmatter.replace(fullAgentBlock, `agent: ${agentId}\n`);
			const updatedContent = content.replace(frontmatter, updatedFrontmatter);

			fs.writeFileSync(filePath, updatedContent, "utf-8");
			updatedFilesCount++;
		}
	}
}

// ۳. ذخیره تغییرات در data/agents.json
fs.writeFileSync(AGENTS_JSON_PATH, JSON.stringify(agentsData, null, 2), "utf-8");

console.log("\n====================================");
console.log(` عملیات با موفقیت انجام شد!`);
console.log(` تعداد ${updatedFilesCount} فایل آگهی به ساختار جدید آپدیت شدند.`);
console.log(` تعداد ${newAgentsCount} مشاور جدید به data/agents.json اضافه شدند.`);
console.log("====================================\n");