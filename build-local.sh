# برای تست محلی از داخل پوشه مشتری (مثلاً bash ../astro-mxc-property/build-local.sh):
#!/usr/bin/env bash
set -euo pipefail

CORE_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(pwd)"

if [ "$CORE_DIR" = "$ROOT_DIR" ]; then
  echo "❌ خطا: این اسکریپت باید از داخل پوشه پروژه مشتری اجرا شود."
  exit 1
fi

CLIENT_CONFIGS_DIR="${CLIENT_CONFIGS_DIR:-../property-client-configs}"
CLIENT_REPO="${CLIENT_REPO:-${TENANT_REPO:-}}"

if [ -z "$CLIENT_REPO" ] && git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  ORIGIN_URL="$(git config --get remote.origin.url || true)"
  CLIENT_REPO="$(echo "$ORIGIN_URL" | sed -E 's#(https?://([^@]+@)?github\.com/|git@github\.com:)##; s#\.git$##; s#^/+##')"
fi

echo "🚀 شروع بیلد محلی از هسته: $CORE_DIR"

rm -rf .core_temp
mkdir -p .core_temp

tar -C "$CORE_DIR" \
  --exclude='.git' \
  --exclude='node_modules' \
  --exclude='dist' \
  --exclude='.core_temp' \
  --exclude='content' \
  --exclude='data' \
  -cf - . | tar -C .core_temp -xf -

rm -f .core_temp/public/CNAME
rm -rf .core_temp/content .core_temp/data

for check_dir in content data; do
  if [ -d "$check_dir" ] && find "$check_dir" -type l 2>/dev/null | grep -q .; then
    echo "❌ خطای امنیتی: استفاده از symlink در پوشه ${check_dir} مجاز نیست!"
    exit 1
  fi
done

mkdir -p .core_temp/content .core_temp/data

if [ -d "content" ] && [ -n "$(ls -A content 2>/dev/null)" ]; then
  cp -a content/. .core_temp/content/
fi

if [ -d "data" ] && [ -n "$(ls -A data 2>/dev/null)" ]; then
  cp -a data/. .core_temp/data/
fi

if [ -d "$CLIENT_CONFIGS_DIR" ] && [ -n "$CLIENT_REPO" ]; then
  node .core_temp/scripts/resolve-client-config.mjs \
    --configs-dir "$CLIENT_CONFIGS_DIR" \
    --repo "$CLIENT_REPO" \
    --out .core_temp/client.config.json

  if [ -d "${CLIENT_CONFIGS_DIR}/overrides/${CLIENT_REPO}" ]; then
    echo "🧩 اعمال overrideهای امن از ${CLIENT_CONFIGS_DIR}/overrides/${CLIENT_REPO}..."
    cp -a "${CLIENT_CONFIGS_DIR}/overrides/${CLIENT_REPO}/." .core_temp/
  fi
else
  echo "⚠️ هشدار: پوشه محلی رجیستری ($CLIENT_CONFIGS_DIR) یافت نشد؛ از client.config.json پیش‌فرض هسته استفاده می‌شود."
fi

PNPM_STORE_DIR="${ROOT_DIR}/.pnpm-store"
mkdir -p "$PNPM_STORE_DIR"

if [ -d "${ROOT_DIR}/node_modules/.astro" ]; then
  mkdir -p .core_temp/node_modules
  mv "${ROOT_DIR}/node_modules/.astro" .core_temp/node_modules/.astro
fi

cd .core_temp
rm -f pnpm-workspace.yaml
pnpm install --no-frozen-lockfile --store-dir "$PNPM_STORE_DIR" --prefer-offline

export NODE_OPTIONS="--max-old-space-size=4096"
pnpm build

cd "$ROOT_DIR"

if [ -d ".core_temp/node_modules/.astro" ]; then
  mkdir -p node_modules
  rm -rf node_modules/.astro
  mv .core_temp/node_modules/.astro node_modules/.astro
fi

rm -rf dist
mv .core_temp/dist ./dist
rm -rf .core_temp

echo "✅ بیلد محلی با موفقیت به پایان رسید!"