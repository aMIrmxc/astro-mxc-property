بریم جلو. برای اینکه همه چیز بدون خطا و قابل تست پیش برود، پیاده‌سازی را در **۶ گامِ پشت‌سرهم** انجام می‌دهیم:

1. **گام ۱:** آماده‌سازی ریپوی هسته (`astro-mxc-property`) و تنظیمات (`property-client-configs`)
2. **گام ۲:** ساخت توکن‌ها و سکرت‌ها (GitHub + Cloudflare)
3. **گام ۳:** ساخت و راه‌اندازی ریپوی بیلدر (`kcproperty/mxc-builder`) و **اولین تست بیلد و دیپلوی دستی**
4. **گام ۴:** دیپلوی ورکر تریگر (`mxc-build-trigger`) روی Cloudflare
5. **گام ۵:** اتصال وبهوک‌ها (Org Webhook روی `kcproperty` + ۲ وبهوک هسته و تنظیمات) و تست End-to-End
6. **گام ۶:** انتقال امن دامنه‌ها از Cloudflare Pages به Workers Custom Domains

---

### گام ۱: به‌روزرسانی هسته و فایل تنظیمات مشتریان

#### ۱. در ریپوی `aMIrmxc/astro-mxc-property`
سه فایل زیر را با نسخه‌های نهایی که در پیام‌های قبل ارسال شد جایگزین کنید:
- `scripts/resolve-client-config.mjs`
- `src/data/settings.ts`
- `astro.config.ts`

سپس در `aMIrmxc/astro-mxc-property` کامیت و پوش کنید.

#### ۲. در ریپوی `aMIrmxc/property-client-configs`
فایل `clientConfigs.json` را باز کنید و برای هر مشتری، فیلد ثابت و یکتای **`cfWorker`** (فقط حروف کوچک انگلیسی، عدد و خط تیره `-`، حداکثر ۶۳ کاراکتر) را اضافه کنید؛ مثلاً:

```json
{
  "clientConfigs": [
    {
      "repo": "kcproperty/client-1",
      "cfWorker": "mxc-client-1",
      "domain": "amlakparsi.ir",
      "noindexPaths": [],
      "maxAllowedProperties": 100000
    }
  ]
}
```

> ⚠️ نام `cfWorker` بعد از اولین دیپلوی نباید تغییر کند، چون نام Worker در کلادفلر و دامنه‌های متصل به آن به این اسم وابسته می‌شوند.

---

هر زمان تغییرات گام ۱ را اعمال و پوش کردید (و در صورت نیاز `scripts/apply-clientConfig.js` را هم چک کردیم)، بفرمایید تا برویم سراغ **گام ۲ (ساخت دقیق توکن‌ها و مقداردهی ساب‌دامین کلادفلر)**.

```text
chore(core): prepare resolve-client-config, settings, and robots/sitemap config for Workers CI
```