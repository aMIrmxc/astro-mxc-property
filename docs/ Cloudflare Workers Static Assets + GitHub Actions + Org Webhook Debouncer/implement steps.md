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




بریم سراغ **گام ۲: ساخت توکن‌ها و دریافت اطلاعات کلادفلر**.

> **نکته پیش‌نیاز:** چون برای توکن `GH_DISPATCH_TOKEN` باید ریپوی `kcproperty/mxc-builder` را انتخاب کنید، همین الان یک ریپوی **Private** خالی با نام `mxc-builder` داخل سازمان `kcproperty` بسازید (بدون README، فقط خود ریپو ایجاد شود و دسترسی آن فقط برای ادمین باشد).

---

### ۱. توکن‌های اکانت `aMIrmxc`
وارد اکانت **`aMIrmxc`** شوید و به مسیر زیر بروید:
`Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token`

1. **`CORE_TOKEN`**:
   - **Resource owner:** `aMIrmxc`
   - **Repository access:** `Only select repositories` ← `aMIrmxc/astro-mxc-property`
   - **Repository permissions:** فقط `Contents: Read-only`

2. **`CLIENT_CONFIGS_TOKEN`**:
   - **Resource owner:** `aMIrmxc`
   - **Repository access:** `Only select repositories` ← `aMIrmxc/property-client-configs`
   - **Repository permissions:** فقط `Contents: Read-only`

---

### ۲. توکن‌های سازمان `kcproperty`
با اکانت Owner سازمان `kcproperty` در همان مسیر `Fine-grained tokens → Generate new token` دو توکن زیر را بسازید:

> اگر داخل سازمان `kcproperty` امکان ساخت Fine-grained PAT غیرفعال بود، از تنظیمات سازمان `kcproperty → Settings → Personal access tokens → Settings` گزینه `Allow access via fine-grained personal access tokens` را فعال کنید.

3. **`CLIENT_READ_TOKEN`**:
   - **Resource owner:** `kcproperty`
   - **Repository access:** `All repositories` *(تا با اضافه شدن مشتریان جدید نیازی به تغییر توکن نباشد)*
   - **Repository permissions:** فقط `Contents: Read-only`

4. **`GH_DISPATCH_TOKEN`** *(مخصوص ورکر کلادفلر)*:
   - **Resource owner:** `kcproperty`
   - **Repository access:** `Only select repositories` ← `kcproperty/mxc-builder`
   - **Repository permissions:** فقط `Actions: Read and write`

---

### ۳. ساخت `WEBHOOK_SECRET`
در ترمینال لوکال خودتان این دستور را بزنید و خروجی آن را ذخیره کنید:
```bash
openssl rand -hex 32
```

---

### ۴. اطلاعات و توکن Cloudflare
وارد داشبورد Cloudflare شوید و از بخش **Workers & Pages → Overview** (ستون سمت راست) این دو مقدار را بردارید:
- **`CLOUDFLARE_ACCOUNT_ID`**: مقدار `Account ID`
- **`WORKERS_SUBDOMAIN`**: فقط پیشوند ساب‌دامین شما در `Your subdomain` (مثلاً اگر `mybrand.workers.dev` است، فقط `mybrand` را بردارید؛ اگر هنوز نساخته‌اید همان‌جا یک‌بار انتخابش کنید).

سپس از مسیر `My Profile (آیکون آدمک بالا راست) → API Tokens → Create Token → Create Custom Token` یک توکن بسازید:
- **Token name:** `mxc-github-actions-deploy`
- **Account Resources:** `Include` → اکانت خودتان
- **Permissions:**
Account → Workers → Admin
Account → Workers Observability → Edit
(اختیاری در صورت وجود: Account → Account Settings → Read)





### گام ۳: راه‌اندازی `kcproperty/mxc-builder` و اولین تست بیلد و دیپلوی

بعد از ساخت توکن بالا، مراحل زیر را روی ریپوی **`kcproperty/mxc-builder`** انجام دهید:

#### ۱. ثبت Secrets و Variable در گیت‌هاب
در `kcproperty/mxc-builder` به مسیر `Settings → Secrets and variables → Actions` بروید:

- در تب **Secrets** این ۵ مورد را بسازید:
  1. `CORE_TOKEN`
  2. `CLIENT_CONFIGS_TOKEN`
  3. `CLIENT_READ_TOKEN`
  4. `CLOUDFLARE_API_TOKEN`
  5. `CLOUDFLARE_ACCOUNT_ID`

- در تب **Variables** این ۱ مورد را بسازید:
  1. `WORKERS_SUBDOMAIN` ← فقط پیشوند ساب‌دامین کلادفلر (بدون `.workers.dev`)

#### ۲. پوش کردن فایل ورک‌فلو
فایل `.github/workflows/deploy-static-assets.yml` (نسخه نهایی بدون `schedule` و بدون `concurrency` که در پیام قبل ارسال شد) را روی شاخه `main` ریپوی `kcproperty/mxc-builder` کامیت و پوش کنید.

#### ۳. اجرای اولین تست دستی
1. در گیت‌هاب وارد تب **`Actions`** ریپوی `kcproperty/mxc-builder` شوید.
2. ورک‌فلو **`Build & Deploy All Clients (kcproperty)`** را باز کنید و روی **`Run workflow`** بزنید.
3. در فیلد `target_repo` مقدار `kcproperty/client-1` را وارد و اجرا کنید.

#### ۴. بررسی نتیجه
اگر همه مراحل سبز شد، وارد داشبورد Cloudflare → `Workers & Pages` شوید؛ باید Worker جدید **`kcproperty-client-1`** ساخته شده باشد و سایت موقتاً روی آدرس زیر بالا بیاید (بدون اینکه هنوز به دامنه اصلی دست بزنیم و سایت قبلی روی Pages قطع شود):
- `https://kcproperty-client-1.<WORKERS_SUBDOMAIN>.workers.dev`
- و مسیر پنل: `https://kcproperty-client-1.<WORKERS_SUBDOMAIN>.workers.dev/admin/`






