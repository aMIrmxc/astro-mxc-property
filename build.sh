#!/usr/bin/env bash

# هیچ فایل اجرایی (package.json, build.sh, src/, scripts/, client.config.json, CNAME, public/admin/) از ریپوی مشتری خوانده یا اجرا نمی‌شود.
# وجود Symlink در پوشه‌های مشتری مسدود می‌شود.
# پس از دریافت client.config.json از ریپوی خصوصی property-tenants، بلافاصله .tenants_temp، .core_temp/.git و متغیرهای توکن (CORE_TOKEN، TENANTS_TOKEN) قبل از اجرای pnpm install و pnpm build حذف/پاک می‌شوند.
# اگر در ریپوی property-tenants پوشه overrides/<repo>/ قرار داده باشید (مثلاً برای پنل ادمین یا استایل اختصاصی تحت کنترل خودتان)، به‌طور خودکار در اولویت قرار می‌گیرد.

set -euo pipefail

echo "🚀 شروع فرایند بیلد امن ۳ لایه‌ای..."

ROOT_DIR="$(pwd)"
CORE_PRECLONED="${CORE_PRECLONED:-0}"
CORE_REPO_URL="${CORE_REPO_URL:-https://github.com/aMIrmxc/astro-mxc-property.git}"
CLIENT_CONFIGS_REPO_URL="${CLIENT_CONFIGS_REPO_URL:-https://github.com/aMIrmxc/property-client-configs.git}"

# ۱. تشخیص شناسه ریپوی مشتری (اولویت با متغیر محیطی CLIENT_REPO یا TENANT_REPO تنظیم‌شده در کلادفلر/اکشن)
CLIENT_REPO="${CLIENT_REPO:-${TENANT_REPO:-}}"
if [ -z "$CLIENT_REPO" ]; then
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    ORIGIN_URL="$(git config --get remote.origin.url || true)"
    CLIENT_REPO="$(echo "$ORIGIN_URL" | sed -E 's#(https?://([^@]+@)?github\.com/|git@github\.com:)##; s#\.git$##; s#^/+##')"
  fi
fi

if [ -z "$CLIENT_REPO" ]; then
  echo "❌ خطا: متغیر CLIENT_REPO تنظیم نشده و از git origin نیز قابل تشخیص نیست!"
  exit 1
fi

echo "🏷️ مشتری هدف: $CLIENT_REPO"

# ۲. دریافت هسته در صورت عدم کلون قبلی
if [ "$CORE_PRECLONED" != "1" ]; then
  if [ -z "${CORE_TOKEN:-}" ]; then
    echo "❌ خطا: متغیر CORE_TOKEN تنظیم نشده است!"
    exit 1
  fi
  rm -rf .core_temp
  AUTH_CORE_REPO="${CORE_REPO_URL/https:\/\//https:\/\/x-access-token:${CORE_TOKEN}@}"
  echo "📥 در حال دانلود هسته اختصاصی (Core)..."
  git clone --quiet --depth 1 "$AUTH_CORE_REPO" .core_temp
else
  echo "📥 هسته اختصاصی (Core) از پیش دریافت شده است..."
fi

# ۳. دریافت تنظیمات اختصاصی مشتری از ریپوی کاملاً خصوصی property-client-configs
EFFECTIVE_CONFIGS_TOKEN="${CLIENT_CONFIGS_TOKEN:-${TENANTS_TOKEN:-${CORE_TOKEN:-}}}"
if [ -z "$EFFECTIVE_CONFIGS_TOKEN" ]; then
  echo "❌ خطا: متغیر CLIENT_CONFIGS_TOKEN (یا CORE_TOKEN) برای دسترسی به ریپوی تنظیمات تنظیم نشده است!"
  exit 1
fi

rm -rf .configs_temp
AUTH_CONFIGS_REPO="${CLIENT_CONFIGS_REPO_URL/https:\/\//https:\/\/x-access-token:${EFFECTIVE_CONFIGS_TOKEN}@}"

echo "🔐 در حال دریافت تنظیمات از ریپوی امن property-client-configs..."
git clone --quiet --depth 1 "$AUTH_CONFIGS_REPO" .configs_temp

node .core_temp/scripts/resolve-client-config.mjs \
  --configs-dir .configs_temp \
  --repo "$CLIENT_REPO" \
  --out .core_temp/client.config.json

# اعمال شخصی‌سازی‌های مورد تایید ادمین در صورت وجود در property-client-configs/overrides/<client-repo>/
CLIENT_OVERRIDE_DIR=".configs_temp/overrides/${CLIENT_REPO}"
if [ -d "$CLIENT_OVERRIDE_DIR" ] && [ -n "$(ls -A "$CLIENT_OVERRIDE_DIR" 2>/dev/null)" ]; then
  echo "🧩 اعمال overrideهای امن از property-client-configs برای ${CLIENT_REPO}..."
  cp -a "${CLIENT_OVERRIDE_DIR}/." .core_temp/
fi

# ۴. پاکسازی فوری توکن‌ها و تاریخچه گیت پیش از لمس هرگونه فایل یا اجرای Node/pnpm
rm -rf .configs_temp .core_temp/.git
unset CORE_TOKEN TENANTS_TOKEN CLIENT_CONFIGS_TOKEN EFFECTIVE_CONFIGS_TOKEN AUTH_CORE_REPO AUTH_CONFIGS_REPO

# ۵. پاکسازی داده‌های تستی و CNAME پیش‌فرض از هسته
echo "🧹 پاکسازی داده‌های تستی هسته..."
rm -rf .core_temp/content .core_temp/data
rm -f .core_temp/public/CNAME

# ۶. بررسی امنیتی پوشه‌های دیتای مشتری (جلوگیری از Symlink)
for check_dir in content data public; do
  if [ -d "$check_dir" ] && find "$check_dir" -type l 2>/dev/null | grep -q .; then
    echo "❌ خطای امنیتی: استفاده از symlink در پوشه ${check_dir} مجاز نیست!"
    exit 1
  fi
done

# ۷. انتقال صرفاً دیتای غیر اجرایی مشتری (نادیده گرفتن کامل client.config.json، build.sh، package.json و...)
echo "📂 در حال انتقال دیتای املاک مشتری..."
mkdir -p .core_temp/content .core_temp/data .core_temp/public

if [ -d "content" ] && [ -n "$(ls -A content 2>/dev/null)" ]; then
  cp -a content/. .core_temp/content/
fi

if [ -d "data" ] && [ -n "$(ls -A data 2>/dev/null)" ]; then
  cp -a data/. .core_temp/data/
fi

# فقط فایل‌های استاتیک عمومی (مثل لوگو) کپی می‌شوند؛ admin و CNAME از مشتری پذیرفته نمی‌شوند
if [ -d "public" ] && [ -n "$(ls -A public 2>/dev/null)" ]; then
  echo "🖼️ در حال کپی فایل‌های استاتیک public مشتری (بدون admin و CNAME)..."
  tar -C public \
    --exclude='admin' \
    --exclude='admin/*' \
    --exclude='CNAME' \
    -cf - . | tar -C .core_temp/public -xf -
fi

# ۸. بازیابی کش تصاویر Astro و استور pnpm
PNPM_STORE_DIR="${ROOT_DIR}/.pnpm-store"
mkdir -p "$PNPM_STORE_DIR"

if [ -d "${ROOT_DIR}/node_modules/.astro" ]; then
  echo "♻️ بازیابی کش تصاویر Astro..."
  mkdir -p .core_temp/node_modules
  mv "${ROOT_DIR}/node_modules/.astro" .core_temp/node_modules/.astro
fi

echo "📦 نصب پکیج‌ها و اجرای بیلد استرو، apply-clientConfig و Pagefind..."
cd .core_temp
rm -f pnpm-workspace.yaml
pnpm install --no-frozen-lockfile --store-dir "$PNPM_STORE_DIR" --prefer-offline

export NODE_OPTIONS="--max-old-space-size=4096"
pnpm build

echo "📤 استخراج خروجی و ذخیره کش برای بیلد بعدی..."
cd "$ROOT_DIR"

if [ -d ".core_temp/node_modules/.astro" ]; then
  mkdir -p node_modules
  rm -rf node_modules/.astro
  mv .core_temp/node_modules/.astro node_modules/.astro
fi

rm -rf dist
mv .core_temp/dist ./dist

echo "🧹 پاکسازی فایل‌های موقت هسته..."
rm -rf .core_temp

echo "✅ بیلد با موفقیت به پایان رسید!"