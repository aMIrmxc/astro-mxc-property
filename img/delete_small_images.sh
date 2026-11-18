#!/usr/bin/env bash
# delete_small_images.sh
# حذف همه عکس‌های کوچکتر از 10 کیلوبایت در دایرکتوری فعلی (و زیرپوشه‌ها)

set -euo pipefail

MAX_BYTES=10240        # 10 کیلوبایت
DRY_RUN=false
DEPTH_ARGS=()

for arg in "$@"; do
  case "$arg" in
    --dry-run)      DRY_RUN=true ;;
    --no-recursive) DEPTH_ARGS=(-maxdepth 1) ;;
    *) echo "گزینهٔ نامعتبر: $arg"; exit 1 ;;
  esac
done

count=0

while IFS= read -r -d '' file; do
  if $DRY_RUN; then
    echo "[آزمایشی] حذف می‌شد: $file"
  else
    rm -f -- "$file"
    echo "🗑️  حذف شد: $file"
  fi
  count=$((count + 1))
done < <(find . "${DEPTH_ARGS[@]}" -type f -size -"${MAX_BYTES}"c \
    \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \
       -o -iname '*.gif' -o -iname '*.bmp' -o -iname '*.webp' \
       -o -iname '*.tiff' -o -iname '*.svg' -o -iname '*.heic' \) -print0)

if $DRY_RUN; then
  echo "ℹ️  تعداد فایل‌های یافت‌شده: $count"
else
  echo "✅ تعداد فایل‌های حذف‌شده: $count"
fi
