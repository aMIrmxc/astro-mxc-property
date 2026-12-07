import fs from "node:fs";
import path from "node:path";

// مسیر پوشه املاک
const PROPERTIES_DIR = path.resolve(process.cwd(), "content/properties");

/**
 * یافتن تمام فایل‌های index.md به صورت بازگشتی
 */
function getIndexFiles(dir, fileList = []) {
    if (!fs.existsSync(dir)) {
        console.error(`پوشه مورد نظر یافت نشد: ${dir}`);
        return fileList;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            getIndexFiles(fullPath, fileList);
        } else if (entry.isFile() && entry.name === "index.md") {
            fileList.push(fullPath);
        }
    }

    return fileList;
}

/**
 * اصلاح ساختار amenities در محتوای فرانت‌متر
 */
function fixAmenitiesContent(fileContent) {
    // جدا کردن بخش Frontmatter از بدنه محتوا
    const fmRegex = /^---\r?\n([\s\S]*?)\r?\n---/;
    const match = fileContent.match(fmRegex);

    if (!match) return { changed: false, content: fileContent };

    const frontmatter = match[1];
    const lines = frontmatter.split(/\r?\n/);
    let isInsideAmenities = false;
    let hasChanged = false;
    let amenitiesIndent = 4;

    const newLines = lines.map((line) => {
        // تشخیص شروع بلوک amenities
        const amenitiesHeaderMatch = line.match(/^(\s*)amenities:\s*\|/);
        if (amenitiesHeaderMatch) {
            isInsideAmenities = true;
            // ایندنت محتوای زیرین باید ۲ اسپیس بیشتر از کلید amenities باشد
            amenitiesIndent = amenitiesHeaderMatch[1].length + 2;
            return line;
        }

        if (isInsideAmenities) {
            // اگر خط خالی بود
            if (line.trim() === "") {
                return "";
            }

            // اگر به کلید بعدی رسیدیم (مثلاً indexInSearch یا هر فیلد دیگر فرانت‌متر)
            if (/^\s{0,2}[a-zA-Z0-9_-]+:/.test(line)) {
                isInsideAmenities = false;
                return line;
            }

            // اصلاح خط‌های دارای علامت -
            if (/^\s*-\s+/.test(line)) {
                hasChanged = true;
                const cleanedText = line.replace(/^\s*-\s+/, "").trimEnd();
                return `${" ".repeat(amenitiesIndent)}${cleanedText}`;
            }

            // اگر خط بدون دش بود اما نیاز به تنظیم تورفتگی داشت
            if (/^\s*[^\s-]/.test(line)) {
                const cleanedText = line.trim();
                const formattedLine = `${" ".repeat(amenitiesIndent)}${cleanedText}`;
                if (formattedLine !== line) {
                    hasChanged = true;
                    return formattedLine;
                }
            }
        }

        return line;
    });

    if (!hasChanged) {
        return { changed: false, content: fileContent };
    }

    const updatedFrontmatter = newLines.join("\n");
    const updatedFullContent = fileContent.replace(
        fmRegex,
        `---\n${updatedFrontmatter}\n---`
    );

    return { changed: true, content: updatedFullContent };
}

// اجرای فرایند
function run() {
    console.log("🔍 در حال جستجوی فایل‌های index.md ...");
    const files = getIndexFiles(PROPERTIES_DIR);
    let updatedCount = 0;

    for (const filePath of files) {
        const originalContent = fs.readFileSync(filePath, "utf-8");
        const { changed, content } = fixAmenitiesContent(originalContent);

        if (changed) {
            fs.writeFileSync(filePath, content, "utf-8");
            const relativePath = path.relative(process.cwd(), filePath);
            console.log(`✅ اصلاح شد: ${relativePath}`);
            updatedCount++;
        }
    }

    console.log(`\n🎉 عملیات به پایان رسید. تعداد ${updatedCount} فایل با موفقیت به‌روزرسانی شدند.`);
}

run();
