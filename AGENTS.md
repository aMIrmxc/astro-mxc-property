# مستندات و دستورالعمل توسعه پروژه Astro MXC Property

## هدف و معماری پروژه

این پروژه بر پایه معماری **Static** و **Jamstack** یک وب‌سایت آگهی املاک برای مشاوران املاک است که به مشاوران املاک فروخته خواد شد و مشاوران املاک سفارش طراحی سایت خود را می‌دهند و از روی این پروژه سایتشان ساخته می‌شود و آن‌ها می‌توانند از طریق پنل Sveltia CMS فایل‌های املاکشان را در سایتشان بارگذاری کنند و در معرض دید بازدیدکنندگان املاک بگذارند.

### معماری ۳ ریپازیتوری (امن و مقیاس‌پذیر)

برای اینکه سورس کد اصلی لو نرود و مشتریان حتی در صورت داشتن دسترسی Write به ریپوی خودشان نتوانند محدودیت‌ها (`maxAllowedProperties`/`maxProperties`)، دامنه یا `CORE_TOKEN` را دستکاری/استخراج کنند، از معماری ۳ ریپازیتوری استفاده می‌شود:

1. **ریپازیتوری ۱ — هسته (`aMIrmxc/astro-mxc-property`) [خصوصی]:**
   - شامل سورس کد کامل Astro، پنل ادمین پیش‌فرض (`public/admin/`)، اسکریپت‌های مرکزی بیلد (`build.sh`، `build-local.sh`، `scripts/resolve-client-config.mjs`، `scripts/apply-clientConfig.js`).
   - بدون `public/CNAME` و بدون دیتای واقعی مشتریان.

2. **ریپازیتوری ۲ — رجیستری تنظیمات مشتریان (`aMIrmxc/property-client-configs`) [کاملاً خصوصی، فقط در اختیار ادمین]:**
   - شامل فایل `clientConfigs.json` (لیست تنظیمات اختصاصی هر املاکی بر اساس `repo` شامل `repo`، `cfWorker`، `domain` — که در دوران تست/پیش از خرید دامنه می‌تواند خالی باشد — `noindexPaths`، `maxAllowedProperties`/`maxProperties` و `disabled`).
   - پوشه `overrides/<owner>/<repo>/`: تنها محل مجاز برای قرار دادن فایل‌های سفارشی و overrideهای هر املاکی (مثل `public/` اختصاصی، لوگو، پنل ادمین یا استایل اختصاصی).

3. **ریپازیتوری ۳ — دیتای اختصاصی هر املاکی (`kcproperty/client-1`, `kcproperty/client-2`, ...):**
   - **فقط شامل دو پوشه غیر اجرایی است:** `content/` (آگهی‌ها و تصاویر) و `data/` (`agents.json`، `info.json`، `images/`، `pages/`).
   - احراز هویت مشتری در پنل Sveltia CMS از طریق **Fine-grained PAT اختصاصی** (محدود به `Contents: Read and write` فقط روی ریپوی همان مشتری) انجام می‌شود.
   - **قانون امنیتی سخت‌گیرانه:** هیچ پوشه یا فایل دیگری از ریپوی املاکی (`public/`، `build.sh`، `package.json`، `src/`، `scripts/`، `client.config.json`، `CNAME`) خوانده یا اجرا نمی‌شود و تمام overrideها منحصراً از ریپوی ۲ (`property-client-configs`) اعمال می‌شوند. استفاده از Symlink در `content/`، `data/` و `overrides/` نیز مسدود است.

### جریان بیلد و دیپلوی با GitHub Actions و Cloudflare Workers Static Assets

فرآیند بیلد و انتشار خودکار در یک ریپوی اختصاصی و کاملاً خصوصی در اکانت `kcproperty` (`kcproperty/mxc-builder` که فقط ادمین به آن دسترسی دارد و روی پلن Free با سهمیه ۲۰۰۰ دقیقه در ماه است) متمرکز شده است تا هیچ توکن یا ورک‌فلوی حساسی در ریپوهای مشتریان قرار نگیرد. دامنه‌های اصلی از داشبورد کلادفلر به‌صورت دستی به Worker مربوطه متصل می‌شوند و فایل‌های `_headers` یا `_redirects` استفاده نمی‌شوند.

#### ۱. نحوه عملکرد سیستم بیلد آنی و Debounce (Cloudflare Worker + Durable Object)

1. یک **GitHub Organization Webhook** روی اکانت `kcproperty` (برای پوشش خودکار همه مشتریان فعلی و آینده، پنهان از کاربران Write) و دو **Repository Webhook** روی `aMIrmxc/astro-mxc-property` و `aMIrmxc/property-client-configs` (با همان URL و `WEBHOOK_SECRET`، رویداد `push` با `application/json`) به سمت Worker به نام `mxc-build-trigger` متصل هستند.
2. با هر `push` روی شاخه پیش‌فرض:
   - Worker ابتدا امضای امنیتی `X-Hub-Signature-256` را اعتبارسنجی می‌کند.
   - برای ریپوهای `kcproperty/*` (به جز `kcproperty/mxc-builder`) بررسی می‌کند که تغییرات واقعاً داخل `content/` یا `data/` بوده باشد (یا `forced` / بریده‌شدن لیست کامیت‌ها در سقف ۲۰ کامیت رخ داده باشد).
   - برای `aMIrmxc/astro-mxc-property` و تغییرات `clientConfigs.json` یا `overrides/` در `aMIrmxc/property-client-configs`، بیلد با حالت **Full Rebuild** (`target_repo: ""`) زمان‌بندی می‌شود.
3. درخواست با قفل عملیات storage (`_withStorageLock`) وارد کلاس `BuildDebouncer` (از نوع **Durable Object** با بکند SQLite) می‌شود تا از Race Condition و بیلدهای تکراری جلوگیری شود:
   - **پنجره صبر (Debounce):** پس از آخرین کامیت هر ریپو **۱۰ دقیقه** صبر می‌کند (`DEBOUNCE_MS = 10 min`).
   - **سقف حداکثری انتظار:** حداکثر **۶۰ دقیقه** پس از اولین کامیت (`MAX_WAIT_MS = 60 min`) بیلد حتماً اجرا می‌شود.
   - **تلاش مجدد مقاوم:** در صورت خطای شبکه یا پاسخ ناموفق گیت‌هاب، با Backoff نمایی (۱ تا ۶۰ دقیقه) تا سقف ۸ بار (`MAX_DISPATCH_ATTEMPTS = 8`) مجدداً تلاش می‌شود تا هیچ بیلدی گم نشود یا حلقه بی‌نهایت ایجاد نگردد.
4. پس از اتمام زمان انتظار، `alarm()` نام تمام ریپوهای آماده را با کاما (`repo1,repo2`) — یا رشته خالی در حالت بیلد کامل — به عنوان ورودی `target_repo` از طریق `workflow_dispatch` به ریپوی `kcproperty/mxc-builder` ارسال می‌کند.

#### ۲. نحوه عملکرد ورک‌فلو تجمیعی گیت‌هاب اکشن (`.github/workflows/deploy-static-assets.yml` در `kcproperty/mxc-builder`)

- **تریگرها:** فقط `workflow_dispatch` (خودکار از طریق Worker یا دستی از تب Actions؛ بدون `schedule` برای حفظ سهمیه ۲۰۰۰ دقیقه پلن Free). ورودی `target_repo` تک‌ریپو، چندریپو با کاما، یا خالی برای بیلد همه مشتریان است.
- **بدون `concurrency`:** عمداً `concurrency` تعریف نشده تا گیت‌هاب دیسپچ‌های در صف مشتریان مختلف را لغو نکند.
- **معماری یک Job واحد (Consolidated Single Job) با Node.js 22 و pnpm 9:**
  1. **دریافت تنظیمات و اعتبارسنجی Workerها:** ریپوی `aMIrmxc/property-client-configs` با `CLIENT_CONFIGS_TOKEN` (یا `CORE_TOKEN`) کلون و `.git` آن حذف می‌شود. نام `cfWorker` از نظر فرمت کلادفلر (حداکثر ۶۳ کاراکتر) و عدم تکراری بودن اعتبارسنجی می‌شود. سپس هسته (`aMIrmxc/astro-mxc-property`) و دیتای مشتریان (`.clients_data`) با `GIT_TERMINAL_PROMPT=0` و timeout پنج‌دقیقه‌ای کلون می‌شوند و در مراحل `pnpm install` و `pnpm build` هیچ توکنی در محیط (`env`) وجود ندارد.
  2. **کش دوگانه و مدیریت سقف ۱۰ گیگابایت:**
     - `.pnpm-store` بین همه مشتریان مشترک است و با `core_sha` هسته کلیدگذاری می‌شود.
     - `.astro-cache/<slug>` برای نگهداری کش تصاویر بهینه‌شده Astro (Sharp) به‌صورت مجزا برای هر مشتری ذخیره و بازیابی می‌شود (حتی در صورت شکست بیلد/کانفیگ حفظ می‌شود) و در پایان با مجوز `actions: write` و `gh cache delete` کش‌های قدیمی پاک‌سازی می‌شوند.
  3. **ایزوله‌سازی بین مشتریان:** `node_modules` هسته فقط یک‌بار نصب می‌شود و برای هر مشتری یک کپی تمیز از هسته (`.core_work`) ساخته می‌شود، `node_modules/.vite` و `.astro` پاک‌سازی می‌شوند، Symlink در `content/`، `data/` و `overrides/` مسدود می‌شود، `resolve-client-config.mjs` (با پشتیبانی از `cfWorker` و `WORKERS_SUBDOMAIN` برای تولید `siteUrl` روی `*.workers.dev` هنگام خالی بودن `domain`) و `overrides/<repo>/` اعمال می‌شوند و سپس `pnpm build` (`astro build` + `apply-clientConfig.js` + `pagefind`) اجرا می‌شود.
  4. **مقاومت در برابر خطا:** شکست کلون، بیلد یا دیپلوی یک مشتری باعث توقف سایر مشتریان نمی‌شود و خطاها در پایان گزارش می‌شوند.
  5. **آماده‌سازی برای Static Assets:** فایل `dist/CNAME` حذف شده و `wrangler.jsonc` با `workers_dev: true` (برای دسترسی عمومی `*.workers.dev` در سایت‌های تست/بدون دامنه)، `observability: { enabled: true }`، `not_found_handling: "404-page"` و `html_handling: "auto-trailing-slash"` (بدون کلید `routes` جهت حفظ دامنه‌های دستی داشبورد) تولید می‌شود و سپس در صورت وجود خروجی، `wrangler@4 deploy` (همراه با یک تلاش مجدد پس از ۱۵ ثانیه در خطاهای گذرا) روی **Cloudflare Workers Static Assets** اجرا می‌شود.

#### ۳. متغیرها و سکرت‌های مورد نیاز

- **در ریپوی `kcproperty/mxc-builder`:**
  - **Secrets:**
    - `CORE_TOKEN` (Fine-grained PAT اکانت `aMIrmxc` با دسترسی فقط‌خواندنی به `aMIrmxc/astro-mxc-property`)
    - `CLIENT_CONFIGS_TOKEN` (Fine-grained PAT اکانت `aMIrmxc` با دسترسی فقط‌خواندنی به `aMIrmxc/property-client-configs` — اختیاری اگر `CORE_TOKEN` دسترسی داشته باشد)
    - `CLIENT_READ_TOKEN` (Fine-grained PAT اکانت `kcproperty` با `Contents: Read-only` روی ریپوهای `kcproperty/*`)
    - `CLOUDFLARE_API_TOKEN` (با دسترسی `Account → Workers Scripts → Edit`)
    - `CLOUDFLARE_ACCOUNT_ID`
  - **Variables:**
    - `WORKERS_SUBDOMAIN` (ساب‌دامین `workers.dev` اکانت کلادفلر بدون پسوند `.workers.dev`؛ برای ساخت `siteUrl` سایت‌های بدون دامنه)
- **در Cloudflare Worker (`mxc-build-trigger`):**
  - **Secrets:**
    - `WEBHOOK_SECRET` (مشترک با Webhookها)
    - `GH_DISPATCH_TOKEN` (Fine-grained PAT اکانت `kcproperty` با دسترسی `Actions: Read and write` فقط روی `kcproperty/mxc-builder`)
  - **Vars (`wrangler.jsonc`):** `BUILDER_REPO`، `BUILDER_WORKFLOW`، `WORKFLOW_REF`، `CORE_REPO`، `CONFIGS_REPO`، `CLIENT_ORG_PREFIX` و `observability.enabled: true`.

#### ۴. راهنمای مقیاس‌پذیری (Scaling)

- **تا ~۲۵–۳۰ مشتری:** همین ساختار یک Job تجمیعی بهینه‌ترین حالت از نظر هزینه دقیقه و سرعت است.
- **بالای ۳۰ مشتری:** اتکا به Webhook Debouncer برای بیلدهای روزانه (فقط مشتریان تغییریافته) و شکستن بیلد سراسری به دسته‌های ۱۰–۱۵ تایی (Chunked Matrix) یا استفاده از Self-Hosted Runner.

### روش دوم CI (راهکار ثانویه): بیلد در کلادفلر پیجز (Cloudflare Pages)

این روش به عنوان راهکار پشتیبان/ثانویه مستند و پشتیبانی می‌شود:

- **Environment Variables ضروری در کلادفلر:**
  - `SKIP_DEPENDENCY_INSTALL=true` (برای جلوگیری از اجرای خودکار `install` روی ریپوی مشتری پیش از `build.sh`)
  - `CORE_TOKEN` (Secret — دسترسی فقط‌خواندنی به `aMIrmxc/astro-mxc-property`)
  - `CLIENT_CONFIGS_TOKEN` (Secret — اختیاری اگر `CORE_TOKEN` به `property-client-configs` هم دسترسی داشته باشد)
  - `CLIENT_REPO` به‌صورت خودکار از `git remote origin` تشخیص داده می‌شود (و در صورت نیاز قابل ست کردن دستی است).

- **Build command در کلادفلر:**

  ```bash
  rm -rf .core_temp && git clone --quiet --depth 1 "https://x-access-token:${CORE_TOKEN}@github.com/aMIrmxc/astro-mxc-property.git" .core_temp && CORE_PRECLONED=1 bash .core_temp/build.sh
  ```

- **مراحل داخلی `build.sh`:**
  1. تشخیص `CLIENT_REPO` (از متغیر محیطی یا `git origin`).
  2. کلون ریپوی `property-client-configs` و استخراج تنظیمات مشتری توسط `scripts/resolve-client-config.mjs` به `.core_temp/client.config.json`.
  3. اعمال `overrides/<CLIENT_REPO>/` از `property-client-configs` (در صورت وجود).
  4. پاکسازی فوری توکن‌ها (`unset CORE_TOKEN CLIENT_CONFIGS_TOKEN ...`) و حذف `.tenants_temp`/`.configs_temp` و `.core_temp/.git` **قبل از اجرای Node/pnpm**.
  5. بررسی عدم وجود Symlink در پوشه‌های مشتری و انتقال صرفاً `content/`، `data/` و فایل‌های استاتیک مجاز `public/` (به جز `admin/` و `CNAME`).
  6. اطمینان از نصب بودن `pnpm` و اجرای `pnpm install` + `pnpm build`.
  7. در مرحله `postbuild` ابتدا `scripts/apply-clientConfig.js` اجرا می‌شود (`dist/CNAME` از روی `domain` ساخته می‌شود و `backend.repo` در `dist/admin/config.yml` از روی `repo` جایگزین می‌شود) و سپس `pagefind` فقط صفحات آگهی‌ها (`properties/*/*.html`) را ایندکس می‌کند.

---

## ساختار پروژه اصلی سورس کد

```text
.
├── AGENTS.md
├── astro.config.ts
├── biome.json
├── build.sh
├── build-local.sh
├── client.config.json
├── content/
│   ├── properties/
│   │   └── <property-id>/
│   │       ├── index.md
│   │       ├── 0.jpg (یا .jpeg / .webp و سایر تصاویر گالری)
│   │       └── placeholder.png (در برخی آگهی‌ها)
│   ├── contentsImage/
│   └── images/
├── data/
│   ├── agents.json
│   ├── images/
│   │   ├── hero/
│   │   └── logo/
│   ├── info.json
│   ├── info/
│   │   └── img/
│   └── pages/
│       ├── about.mdx
│       └── faq.json
├── keystatic.config.ts
├── migrate-agents.mjs
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
├── properties/
├── public/
│   ├── admin/
│   │   ├── config.yml
│   │   └── index.html
│   ├── cities.json
│   ├── fonts/
│   │   └── vazirmatn/
│   │       ├── Vazirmatn-Black.woff2
│   │       ├── Vazirmatn-Bold.woff2
│   │       ├── Vazirmatn-Light.woff2
│   │       ├── Vazirmatn-Medium.woff2
│   │       └── Vazirmatn-Regular.woff2
│   ├── kc.png
│   └── og-image.jpg
├── scripts/
│   ├── apply-clientConfig.js
│   ├── assign-random-images.mjs
│   ├── create-properties.js
│   ├── find-created-date-from-slug-id.ts
│   ├── fix-amenities.mjs
│   ├── move-property-images.mjs
│   └── resolve-client-config.mjs
├── src/
│   ├── assets/
│   │   ├── image/
│   │   │   ├── amirmxc.png
│   │   │   └── cover.png
│   │   └── properties/
│   ├── components/
│   │   ├── AlpinePropertyCard.astro
│   │   ├── BaseHead.astro
│   │   ├── explore.astro
│   │   ├── FeaturedProperties.astro
│   │   ├── FormattedDate.astro
│   │   ├── LatestProperties.astro
│   │   ├── layout/
│   │   │   ├── Footer.astro
│   │   │   └── Header.astro
│   │   ├── Paginator.astro
│   │   ├── PropertiesSection.astro
│   │   ├── property/
│   │   │   ├── PropertyFeatures.astro
│   │   │   ├── PropertyGallery.astro
│   │   │   ├── PropertyMap.astro
│   │   │   └── PropertySidebar.astro
│   │   ├── PropertyCard.astro
│   │   ├── PropertyPagefind.astro
│   │   ├── SearchButton.astro
│   │   ├── SearchLogic.astro
│   │   ├── SkipLink.astro
│   │   ├── Slider.astro
│   │   ├── SocialList.astro
│   │   ├── TestAlert.astro
│   │   ├── TestWizardAlert.astro
│   │   ├── ThemeProvider.astro
│   │   ├── ThemeToggle.astro
│   │   ├── ToTopButton.astro
│   │   └── ui/
│   │       ├── Button.astro
│   │       ├── CountUp.astro
│   │       ├── JalaliDatePick.astro
│   │       ├── SplitForm.astro
│   │       └── TestForm.astro
│   ├── content.config.ts
│   ├── data/
│   │   ├── property.ts
│   │   └── settings.ts
│   ├── env.d.ts
│   ├── icons/
│   │   ├── bale.svg
│   │   └── eitaa.svg
│   ├── layouts/
│   │   ├── Base.astro
│   │   └── PropertyDetails.astro
│   ├── pages/
│   │   ├── 404.astro
│   │   ├── about.astro
│   │   ├── explore.astro
│   │   ├── faq.astro
│   │   ├── featured.astro
│   │   ├── index.astro
│   │   ├── latest.astro
│   │   ├── properties/
│   │   │   ├── index.astro
│   │   │   └── [...slug].astro
│   │   └── [province]/
│   │       └── c/
│   │           └── [city]/
│   │               └── [discriminant]/
│   │                   └── [propertyType]/
│   │                       └── index.astro
│   ├── plugins/
│   │   ├── admonitions.ts
│   │   ├── alpine.ts
│   │   ├── github-cards.ts
│   │   └── satteri.ts
│   ├── site.config.ts
│   ├── styles/
│   │   ├── blocks/
│   │   │   ├── hero.css
│   │   │   └── search.css
│   │   ├── colorpalette.css
│   │   ├── components/
│   │   │   ├── admonition.css
│   │   │   ├── github-card.css
│   │   │   ├── jalalidatepicker.css
│   │   │   └── sweetalert.css
│   │   ├── fonts.css
│   │   ├── global.css
│   │   ├── template.css
│   │   └── typography.css
│   ├── types.ts
│   └── utils/
│       ├── alert.ts
│       ├── cn.ts
│       ├── countUp.ts
│       ├── date.ts
│       ├── district.ts
│       ├── domElement.ts
│       ├── neighborhood.ts
│       ├── numbers.ts
│       ├── pagefind.ts
│       ├── propertySort.ts
│       ├── property.ts
│       ├── remark.ts
│       ├── siteAssets.ts
│       └── webmentions.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## تنظیمات پکیج و وابستگی‌ها (`package.json`)

```json
{
	"name": "astro-mxc",
	"type": "module",
	"version": "1.0.0",
	"private": true,
	"scripts": {
		"postinstall": "npm rebuild sharp --force",
		"dev": "astro dev",
		"start": "astro dev",
		"build": "astro build",
		"postbuild": "node scripts/apply-clientConfig.js && pagefind --site dist --glob \"properties/*/*.html\"",
		"preview": "astro preview",
		"check": "astro check && biome check",
		"lint": "biome check --write",
		"format": "prettier -w . --cache",
		"cms": "decap-server"
	},
	"dependencies": {
		"@alpinejs/collapse": "^3.16.3",
		"@alpinejs/intersect": "^3.16.3",
		"@astrojs/alpinejs": "^1.0.0",
		"@astrojs/markdoc": "^2.0.9",
		"@astrojs/markdown-satteri": "^0.3.8",
		"@astrojs/mdx": "7.0.8",
		"@astrojs/react": "^6.0.5",
		"@astrojs/rss": "4.0.19",
		"@astrojs/sitemap": "3.7.3",
		"@keystatic/astro": "^6.0.0",
		"@keystatic/core": "^0.6.9",
		"@majidh1/jalalidatepicker": "^1.0.0",
		"@pagefind/component-ui": "^1.5.2",
		"@tailwindcss/vite": "4.3.2",
		"@types/alpinejs": "^3.13.11",
		"@types/react": "^19.2.18",
		"@types/react-dom": "^19.2.7",
		"alpinejs": "^3.16.3",
		"animate.css": "^4.1.1",
		"astro": "7.2.6",
		"astro-expressive-code": "^0.44.0",
		"astro-icon": "^1.1.5",
		"astro-robots-txt": "^1.0.0",
		"astro-webmanifest": "^1.0.0",
		"clsx": "^2.1.1",
		"countup.js": "^2.10.1",
		"cssnano": "^8.0.2",
		"glightbox": "^3.3.1",
		"hastscript": "^9.0.0",
		"mdast-util-directive": "^3.0.0",
		"mdast-util-to-markdown": "^2.1.2",
		"mdast-util-to-string": "^4.0.0",
		"react": "^19.2.8",
		"react-dom": "^19.2.8",
		"satteri": "^0.10.5",
		"sharp": "^0.34.5",
		"sweetalert2": "^11.26.25",
		"swiper": "^14.2.0",
		"tailwind-merge": "^3.6.0",
		"tailwindcss": "^4.3.2"
	},
	"devDependencies": {
		"@astrojs/check": "^0.9.10",
		"@biomejs/biome": "^2.5.1",
		"@iconify-json/mdi": "^1.2.2",
		"@pagefind/default-ui": "^1.5.2",
		"@tailwindcss/typography": "^0.5.20",
		"@types/alpinejs__collapse": "^3.13.4",
		"@types/alpinejs__intersect": "^3.13.4",
		"@types/hast": "^3.0.4",
		"@types/mdast": "^4.0.4",
		"@types/node": "^26.0.1",
		"autoprefixer": "^10.5.2",
		"decap-server": "^3.11.6",
		"pagefind": "^1.5.2",
		"prettier": "^3.9.4",
		"prettier-plugin-astro": "0.14.1",
		"prettier-plugin-tailwindcss": "^0.8.0",
		"reading-time": "^1.5.0",
		"typescript": "^6.0.3"
	},
	"overrides": {
		"sharp": "^0.34.5"
	}
}
```

---

## تنظیمات اختصاصی مشتری (`client.config.json` و `src/data/settings.ts`)

### `client.config.json` (در ریشه پروژه — در بیلد تولیدی از `property-client-configs` و `resolve-client-config.mjs` تولید می‌شود)

```json
{
	"repo": "amirmxc/astro-mxc-property",
	"domain": "amlakparsi.ir",
	"workerName": "mxc-client-1",
	"siteUrl": "https://amlakparsi.ir",
	"noindexPaths": [],
	"maxAllowedProperties": 100000
}
```

### `src/data/settings.ts`

```ts
import clientConfig from "../../client.config.json";

const cfg = clientConfig as {
	repo?: string;
	domain?: string;
	workerName?: string;
	siteUrl?: string;
	noindexPaths?: string[];
	maxAllowedProperties?: number;
	maxProperties?: number;
};

const rawDomain = String(cfg.domain ?? "")
	.trim()
	.replace(/^https?:\/\//, "")
	.replace(/\/+$/, "")
	.toLowerCase();

const rawSiteUrl = String(cfg.siteUrl ?? "").trim().replace(/\/+$/, "");

const resolvedSiteUrl = rawSiteUrl
	? /^https?:\/\//.test(rawSiteUrl)
		? rawSiteUrl
		: `https://${rawSiteUrl}`
	: rawDomain
		? `https://${rawDomain}`
		: "";

if (!resolvedSiteUrl) {
	console.warn(
		"⚠️ [settings] siteUrl خالی است: نه domain ثبت شده و نه fallback workers.dev (WORKERS_SUBDOMAIN).",
	);
}

const resolvedMaxProperties = cfg.maxAllowedProperties ?? cfg.maxProperties;

export const domain = rawDomain;
export const siteUrl = resolvedSiteUrl;
export const workerName = String(cfg.workerName ?? "").trim().toLowerCase();
export const repo = String(cfg.repo ?? "").trim();
export const noindexPaths = Array.isArray(cfg.noindexPaths) ? cfg.noindexPaths : [];
export const maxProperties = resolvedMaxProperties;
export const maxAllowedProperties = resolvedMaxProperties;

export default clientConfig;
```

*(در `astro.config.ts`، تنظیم `robotsTxt` از `sitemap: Boolean(siteUrl) && !blockAllIndexing` پشتیبانی می‌کند و در صورت وجود `"/"` در `noindexPaths` — مناسب سایت‌های تست `*.workers.dev` — به‌طور خودکار `Disallow: /` اعمال می‌شود.)*

---

## تعریف کالکشن املاک در `src/content.config.ts`

```ts
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// ==========================================
// 🛠️ توابع کمکی هوشمند برای حذف null و ""
// ==========================================

// تبدیل مقادیر خالی، null، NaN به undefined (حذف کامل فیلد عددی)
const safeNumber = z.preprocess((val) => {
	if (val === null || val === undefined || val === "") return undefined;
	if (typeof val === "number") return isNaN(val) ? undefined : val;
	if (typeof val === "string") {
		const trimmed = val.trim();
		if (trimmed === "" || trimmed.toLowerCase().includes("nan"))
			return undefined;
		const parsed = Number(trimmed);
		return isNaN(parsed) ? undefined : parsed;
	}
	return undefined;
}, z.number().optional());

// اعتبارسنجی سال ساخت با پاک‌سازی خودکار
const safeYear = z.preprocess((val) => {
	if (val === null || val === undefined || val === "") return undefined;
	if (typeof val === "number") return isNaN(val) ? undefined : val;
	if (typeof val === "string") {
		const trimmed = val.trim();
		if (trimmed === "" || trimmed.toLowerCase().includes("nan"))
			return undefined;
		const parsed = Number(trimmed);
		return isNaN(parsed) ? undefined : parsed;
	}
	return undefined;
}, z.number().min(1300).max(1500).optional());

// تبدیل استرینگ‌های خالی یا null به undefined (حذف کامل فیلد متنی)
const cleanString = z.preprocess((val) => {
	if (val === null || val === undefined) return undefined;
	if (typeof val === "string") {
		const trimmed = val.trim();
		return trimmed === "" ? undefined : trimmed;
	}
	return val;
}, z.string().optional());

// ==========================================
// 📦 اسکیما کالکشن املاک (Properties)
// ==========================================

const properties = defineCollection({
	loader: glob({ base: "./content/properties", pattern: "**/index.{md,mdx}" }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),

			// اگر خالی یا نال بود مقدار default قرار می‌گیرد
			agent: z
				.preprocess((val) => {
					if (!val || typeof val !== "string" || val.trim() === "")
						return "default";
					return val;
				}, z.string())
				.default("default"),

			// مدیریت هوشمند مقادیر معامله و حذف فیلدهای خالی از value
			deal: z.object({
				discriminant: z.enum(["sale", "rent"]),
				value: z
					.object({
						price: safeNumber,
						deposit: safeNumber,
						monthlyRent: safeNumber,
					})
					.transform((val) => {
						// حذف فیلدهایی که در نوع معامله مقدار ندارند
						const cleaned: Record<string, number> = {};
						if (val.price !== undefined) cleaned.price = val.price;
						if (val.deposit !== undefined) cleaned.deposit = val.deposit;
						if (val.monthlyRent !== undefined)
							cleaned.monthlyRent = val.monthlyRent;
						return cleaned;
					}),
			}),

			propertyType: z.enum(["apartment", "villa", "commercial"]),
			publishDate: z.coerce.date().default(() => new Date()),
			status: z.enum(["موجود", "فروخته شد", "اجاره‌ شد"]).default("موجود"),
			pinned: z.boolean().default(false),

			region: z
				.object({
					discriminant: z.string(),
					value: z.string(),
				})
				.transform((data) => ({
					province: data.discriminant,
					city: data.value,
				})),

			district: safeNumber,
			neighborhood: z.string().optional(),

			latitude: safeNumber,
			longitude: safeNumber,

			// پارس مختصات به همراه نادیده‌گرفتن ایمن مقادیر خالی یا نال
			coordinates: z
				.preprocess((val) => {
					if (val === null || val === undefined) return undefined;
					if (typeof val === "string") {
						const trimmed = val.trim();
						return trimmed === "" ? undefined : trimmed;
					}
					return undefined;
				}, z.string().optional())
				.transform((val, ctx) => {
					if (!val) return undefined; // در صورت خالی بودن بدون خطا undefined می‌شود

					const cleanVal = val
						.replace(/[،]/g, ",")
						.replace(/\u200c|\u200d/g, " ")
						.trim();

					const matches = cleanVal.match(/[-+]?\d*\.?\d+/g);

					if (matches && matches.length >= 2) {
						const lat = parseFloat(matches[0]);
						const lng = parseFloat(matches[1]);

						if (isNaN(lat) || lat < -90 || lat > 90) {
							ctx.addIssue({
								code: z.ZodIssueCode.custom,
								message:
									"عرض جغرافیایی (عدد اول) نامعتبر است (باید بین -90 تا 90 باشد)",
							});
							return z.NEVER;
						}

						if (isNaN(lng) || lng < -180 || lng > 180) {
							ctx.addIssue({
								code: z.ZodIssueCode.custom,
								message:
									"طول جغرافیایی (عدد دوم) نامعتبر است (باید بین -180 تا 180 باشد)",
							});
							return z.NEVER;
						}

						return { lat, lng };
					}

					ctx.addIssue({
						code: z.ZodIssueCode.custom,
						message: "فرمت مختصات نامعتبر است. مثال صحیح: 32.632486,51.697940",
					});
					return z.NEVER;
				}),

			area: safeNumber,
			builtArea: safeNumber,
			rooms: safeNumber,
			floor: safeNumber,
			totalFloors: safeNumber,
			yearBuilt: safeYear,

			hasParking: z.boolean().default(false),
			hasElevator: z.boolean().default(false),
			hasStorage: z.boolean().default(false),
			hasBalcony: z.boolean().default(false),

			// مشخصات تکمیلی: اگر نال یا فاقد مقدار باشد، کلاً حذف می‌شود
			additionalFeatures: z
				.preprocess(
					(val) => {
						if (!val || typeof val !== "object") return undefined;
						return val;
					},
					z.object({
						coolingHeating: cleanString,
						floorMaterial: cleanString,
						restroom: cleanString,
						waterHeater: cleanString,
						documentStatus: cleanString,
						amenities: cleanString,
					}),
				)
				.optional()
				.transform((obj) => {
					if (!obj) return undefined;
					// اگر تمام گزینه‌های داخلی خالی باشند، کل آبجکت حذف می‌شود
					const hasAny = Object.values(obj).some((v) => v !== undefined);
					if (!hasAny) return undefined;

					// فقط فیلدهای پر شده باقی می‌مانند
					const cleaned: Record<string, string> = {};
					for (const [k, v] of Object.entries(obj)) {
						if (v !== undefined) cleaned[k] = v;
					}
					return cleaned;
				}),

			indexInSearch: z.boolean().default(true),
			adminNote: cleanString,
			instagramVideoLink: cleanString,

			images: z
				.preprocess((val: any) => {
					if (!Array.isArray(val)) return [];
					return val.filter(
						(item) => item !== null && item !== undefined && item !== "",
					);
				}, z.array(image()))
				.default([])
				.transform((imgs) =>
					imgs.map((src) => ({
						src,
						alt: "تصویر ملک",
					})),
				),
		}),
});

export const collections = { properties };
```

---

## اصول و نکات مهم توسعه

- در آخر پیام ات، متن commit رو هم به صورت انگلیسی بنویس.
- در طراحی و پیاده‌سازی رابط کاربری (UI)، اگر داده‌ای برای بخشی وجود نداشت، کامپوننت مربوط به آن داده نباید اصلاً نمایش داده شود.
- اگر احتمال می‌دهی کدی که می‌نویسی در بخش‌های دیگر پروژه نیز استفاده خواهد شد، آن را در قالب یک فایل جداگانه قرار بده.
- کامنت‌هایی که با `!` شروع می‌شوند، تحت هیچ شرایطی نباید حذف شوند.
- صفحات باید در ساختار زیر قرار بگیرند:

```astro
<PageLayout meta={meta}>
	<div class="flex w-full flex-col items-center justify-center text-center">
		<section
			class="group relative h-[500px] w-full overflow-hidden shadow-2xl md:h-[650px]"
		>
		</section>
	</div></PageLayout
>
```

- در صورت نیاز از utils های آماده پروژه (`src/utils/property.ts`، `src/utils/numbers.ts`، `src/utils/alert.ts`، `src/utils/pagefind.ts`، `src/utils/propertySort.ts`، `src/utils/district.ts`، `src/utils/neighborhood.ts`) import و استفاده کن.
- در تولید کد UI از کامپوننت‌های آماده موجود در خود پروژه (مثل `src/components/ui/Button.astro` و کامپوننت‌های `src/components/property/*`) استفاده کن. اگر فایلی را نداشتی بگو تا برایت ارسال شود.
- اگر پاسخی می‌دهی کل فایل را بازنویسی کن و بفرست.

---

## توابع کمکی املاک (`src/utils/property.ts`)

```ts
import type { CollectionEntry } from "astro:content";
import {
	toPersianDigits,
	formatPersianNumber,
	formatPersianPrice,
} from "./numbers";

export type Property = CollectionEntry<"properties">;

// ۱. دیکشنری‌های استاندارد و تمیز (بدون فاصله‌های اضافی در ابتدا یا انتها)
export const PROPERTY_TYPES = {
	apartment: "آپارتمان",
	villa: "ویلایی",
	commercial: "تجاری/اداری",
} as const;

export const DEAL_TYPES = {
	sale: "فروش",
	rent: "رهن و اجاره",
} as const;

export const categoryLabels = {
	"sale-apartment": "فروش آپارتمان",
	"sale-villa": "فروش ویلایی",
	"sale-commercial": "فروش تجاری/اداری",
	"rent-apartment": "اجاره آپارتمان",
	"rent-villa": "اجاره ویلایی",
	"rent-commercial": "اجاره تجاری/اداری",
} as const;

export type Category = keyof typeof categoryLabels;
export type DealType = Property["data"]["deal"]["discriminant"];
export type PropertyType = Property["data"]["propertyType"];
export type PropertyStatus = Property["data"]["status"];

// ۲. توابع دریافت عنوان با اعتبارسنجی
export function getPropertyTypeLabel(type?: string | null): string {
	if (!type) return "";
	return PROPERTY_TYPES[type as keyof typeof PROPERTY_TYPES] ?? type;
}

export function getDealTypeLabel(deal?: string | null): string {
	if (!deal) return "";
	return DEAL_TYPES[deal as keyof typeof DEAL_TYPES] ?? deal;
}

// ۳. استخراج و پارس اسلاگ دسته‌بندی
export function getCategorySlug(property: Property): Category {
	return `${property.data.deal.discriminant}-${property.data.propertyType}` as Category;
}

export function parseCategorySlug(slug: string): {
	dealType: DealType;
	propertyType: PropertyType;
} {
	const [dealType, propertyType] = slug.split("-");
	return {
		dealType: dealType as DealType,
		propertyType: propertyType as PropertyType,
	};
}

// ۴. فرمت‌بندی مبالغ به صورت فارسی، خوانا و با کلمات میلیون/میلیارد
export function formatPrice(
	price: number | null | undefined,
	fallback = "تماس بگیرید",
): string {
	if (price == null || price === 0) return fallback;

	if (price < 1_000_000) {
		return `${formatPersianNumber(price)} تومان`;
	}

	if (price < 1_000_000_000) {
		const millions = price / 1_000_000;
		const formatted = Number.isInteger(millions)
			? millions
			: Number(millions.toFixed(1));
		return `${toPersianDigits(formatted)} میلیون تومان`;
	}

	const billions = price / 1_000_000_000;
	const formatted = Number.isInteger(billions)
		? billions
		: Number(billions.toFixed(2));
	return `${toPersianDigits(formatted)} میلیارد تومان`;
}

// استخراج وضعیت و مقادیر دقیق معامله (با تشخیص خودکار رهن کامل)
export function getDealPriceInfo(property: Property) {
	const { deal } = property.data;

	if (deal.discriminant === "sale") {
		const hasPrice = deal.value.price != null && deal.value.price > 0;
		return {
			type: "sale" as const,
			hasPrice,
			price: hasPrice ? deal.value.price : undefined,
			isFullMortgage: false,
			hasDeposit: false,
			hasMonthlyRent: false,
			deposit: undefined,
			monthlyRent: undefined,
		};
	}

	const hasDeposit = deal.value.deposit != null && deal.value.deposit > 0;
	const hasMonthlyRent =
		deal.value.monthlyRent != null && deal.value.monthlyRent > 0;
	const isFullMortgage = hasDeposit && deal.value.monthlyRent === 0;

	return {
		type: "rent" as const,
		hasPrice: hasDeposit || hasMonthlyRent,
		price: undefined,
		isFullMortgage,
		hasDeposit,
		hasMonthlyRent,
		deposit: hasDeposit ? deal.value.deposit : undefined,
		monthlyRent: hasMonthlyRent ? deal.value.monthlyRent : undefined,
	};
}

// فرمت قیمت کارت‌ها (با پشتیبانی از رهن کامل وقتی monthlyRent برابر 0 باشد)
export function formatCardPrice(
	property: Property,
	fallback = "تماس‌بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice
			? `${formatPersianNumber(info.price)} تومان`
			: fallback;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianNumber(info.deposit)} تومان`;
	}

	if (info.hasDeposit || info.hasMonthlyRent) {
		const depositText = info.hasDeposit
			? `${formatPersianNumber(info.deposit)} تومان`
			: fallback;
		const rentText = info.hasMonthlyRent
			? `${formatPersianNumber(info.monthlyRent)} تومان`
			: fallback;
		return `${depositText} / ${rentText}`;
	}

	return fallback;
}

// فرمت متنی دقیق به تومان (مناسب SEO، اشتراک‌گذاری و پیام آماده)
export function formatExactDealPrice(
	property: Property,
	fallback = "تماس بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "sale") {
		return info.hasPrice
			? `قیمت: ${formatPersianPrice(info.price)} تومان`
			: `قیمت: ${fallback}`;
	}

	if (info.isFullMortgage) {
		return `رهن کامل: ${formatPersianPrice(info.deposit)} تومان`;
	}

	const parts: string[] = [];
	if (info.hasDeposit)
		parts.push(`رهن: ${formatPersianPrice(info.deposit)} تومان`);
	if (info.hasMonthlyRent)
		parts.push(`اجاره: ${formatPersianPrice(info.monthlyRent)} تومان`);

	return parts.length > 0 ? parts.join(" | ") : fallback;
}

// ۵. فرمت‌بندی هوشمند قیمت برای انواع معامله (فروش یا رهن و اجاره)
export function formatRentPrice(
	property: Property,
	fallback = "تماس بگیرید",
): string {
	const info = getDealPriceInfo(property);

	if (info.type === "rent") {
		if (info.isFullMortgage) {
			return `رهن کامل: ${formatPrice(info.deposit, fallback)}`;
		}

		const parts: string[] = [];
		if (info.hasDeposit)
			parts.push(`ودیعه: ${formatPrice(info.deposit, fallback)}`);
		if (info.hasMonthlyRent)
			parts.push(`اجاره: ${formatPrice(info.monthlyRent, fallback)}`);

		return parts.length > 0 ? parts.join(" | ") : fallback;
	}

	return info.hasPrice ? formatPrice(info.price, fallback) : fallback;
}

// ۶. آدرس اختصاصی ملک با هماهنگی Astro 5 Content Collections
export function getPropertyUrl(property: Property): string {
	return `/properties/${property.id}`;
}

// ۷. بررسی وضعیت فعال و موجود بودن ملک
export function isPublished(property: Property): boolean {
	return property.data.status === "موجود";
}

// ۸. ساخت خودکار خلاصه مشخصات با مدیریت فیلدهای خالی
export function generateDescription(property: Property): string {
	const data = property.data;
	const dealLabel = getDealTypeLabel(data.deal.discriminant);
	const propLabel = getPropertyTypeLabel(data.propertyType);
	const location = [data.region.province, data.region.city]
		.filter(Boolean)
		.join("، ");

	const parts = [
		`${dealLabel} ${propLabel} در ${location}`,
		data.district ? `منطقه ${toPersianDigits(data.district)}` : null,
		data.area ? `${toPersianDigits(data.area)} متر` : null,
		data.builtArea ? `${toPersianDigits(data.builtArea)} متر زیربنا` : null,
		data.rooms ? `${toPersianDigits(data.rooms)} اتاق` : null,
		data.yearBuilt ? `ساخت ${toPersianDigits(data.yearBuilt)}` : null,
		formatRentPrice(property),
	].filter(Boolean);

	return `${parts.join("، ")}.`;
}

// ۹. استخراج امن مختصات جغرافیایی ملک
export function getPropertyCoordinates(data: Property["data"]) {
	if (
		data.coordinates &&
		typeof data.coordinates.lat === "number" &&
		typeof data.coordinates.lng === "number"
	) {
		return {
			lat: data.coordinates.lat,
			lng: data.coordinates.lng,
			hasValidCoordinates: true,
		};
	}
	if (typeof data.latitude === "number" && typeof data.longitude === "number") {
		return {
			lat: data.latitude,
			lng: data.longitude,
			hasValidCoordinates: true,
		};
	}
	return { lat: null, lng: null, hasValidCoordinates: false };
}

// ! نرمال‌سازی آدرس پیام‌رسان
export function formatMessengerUrl(
	platform: "telegram" | "bale" | "whatsapp",
	rawVal?: string | null,
	starterMessage = "",
): string | null {
	if (!rawVal || !rawVal.trim()) return null;
	const clean = rawVal.trim();

	let baseUrl = clean;
	if (!clean.startsWith("http://") && !clean.startsWith("https://")) {
		const cleanId = clean.replace(/^@/, "");
		if (platform === "telegram") baseUrl = `https://t.me/${cleanId}`;
		if (platform === "bale") baseUrl = `https://ble.ir/${cleanId}`;
		if (platform === "whatsapp") {
			const num = cleanId.replace(/[^0-9]/g, "");
			const formattedNum = num.startsWith("0") ? `98${num.slice(1)}` : num;
			baseUrl = `https://wa.me/${formattedNum}`;
		}
	}

	const cleanBase = baseUrl.split("?")[0];
	return starterMessage
		? `${cleanBase}?text=${encodeURIComponent(starterMessage)}`
		: cleanBase;
}

// ۱۰. استخراج اطلاعات مشاور اختصاصی یا پیش‌فرض سایت
export function resolvePropertyAgent(
	agentId: string | undefined,
	agentsList: any[] | undefined,
	defaultSiteTitle?: string,
	socialDefaults?: { telegram?: string; bale?: string; whatsapp?: string },
) {
	const selectedAgent =
		agentId && agentId !== "default"
			? agentsList?.find((a: any) => a.id === agentId)
			: null;

	// ! بررسی اینکه آیا برای این ملک مشاور اختصاصی ثبت شده است یا خیر
	const agentData: any = selectedAgent || {};
	const hasCustomAgent = Boolean(
		agentData.name?.trim() ||
		agentData.phone?.trim() ||
		agentData.telegram?.trim() ||
		agentData.bale?.trim() ||
		agentData.whatsapp?.trim(),
	);

	// ! نام نمایشی (نام مشاور اختصاصی یا عنوان پیش‌فرض سایت)
	const displayName = hasCustomAgent
		? agentData.name?.trim() || defaultSiteTitle
		: defaultSiteTitle;

	// ! دریافت شماره تماس مستقیم مشاور (فقط در صورت وجود)
	const agentPhone: string | null = agentData.phone?.trim() || null;
	const cleanAgentPhone = agentPhone ? agentPhone.replace(/\s+/g, "") : null;

	// ! تفکیک منابع: اگر مشاور اختصاصی دارد، فقط از داده‌های خودش بخواند و در صورت خالی بودن دکمه ساخته نشود
	const rawTelegram = hasCustomAgent
		? agentData.telegram
		: socialDefaults?.telegram;
	const rawBale = hasCustomAgent ? agentData.bale : socialDefaults?.bale;
	const rawWhatsapp = hasCustomAgent
		? agentData.whatsapp
		: socialDefaults?.whatsapp;

	return {
		agentData,
		hasCustomAgent,
		displayName,
		agentPhone,
		cleanAgentPhone,
		rawTelegram,
		rawBale,
		rawWhatsapp,
	};
}

// ۱۱. ساخت متادیتای SEO و متن اشتراک‌گذاری و پیام آماده
export function buildPropertyTexts(property: Property, fullUrl: string) {
	const { data } = property;
	const propertyTypeLabel = getPropertyTypeLabel(data.propertyType);
	const dealTypeLabel = getDealTypeLabel(data.deal.discriminant);

	const hasArea = data.area !== null && data.area !== undefined;
	const hasBuiltArea = data.builtArea !== null && data.builtArea !== undefined;
	const hasRooms = data.rooms !== null && data.rooms !== undefined;
	const hasFloor = data.floor !== null && data.floor !== undefined;
	const hasYearBuilt = data.yearBuilt !== null && data.yearBuilt !== undefined;

	const features: string[] = [];
	if (data.hasParking) features.push("پارکینگ");
	if (data.hasElevator) features.push("آسانسور");
	if (data.hasStorage) features.push("انباری");
	if (data.hasBalcony) features.push("بالکن");
	const featuresText =
		features.length > 0 ? `دارای ${features.join("، ")}` : "";

	const locationText = [
		data.region.province,
		data.region.city,
		data.district ? `منطقه ${toPersianDigits(data.district)}` : null,
		data.neighborhood || null,
	]
		.filter(Boolean)
		.join("، ");

	const floorText = hasFloor
		? `طبقه ${data.floor === 0 ? "همکف" : toPersianDigits(data.floor)}${data.totalFloors ? ` از ${toPersianDigits(data.totalFloors)}` : ""}`
		: "";

	const yearText = hasYearBuilt
		? `ساخت ${toPersianDigits(data.yearBuilt)}`
		: "";
	const priceDetail = formatExactDealPrice(property);

	const areaDesc = [
		hasArea ? `${toPersianDigits(data.area)} متری` : null,
		hasBuiltArea ? `${toPersianDigits(data.builtArea)} متر زیربنا` : null,
	]
		.filter(Boolean)
		.join(" با ");

	const autoDescription = [
		`${dealTypeLabel} ${propertyTypeLabel}${areaDesc ? ` ${areaDesc}` : ""}${hasRooms ? `، ${toPersianDigits(data.rooms)} اتاق` : ""}`.trim(),
		`در ${locationText}`,
		floorText || null,
		yearText || null,
		featuresText || null,
		priceDetail,
	]
		.filter(Boolean)
		.join(" - ");

	const description =
		autoDescription.length > 160
			? `${autoDescription.slice(0, 157)}...`
			: autoDescription;

	const shareSpecs = [floorText, yearText ? `سال ${yearText}` : ""].filter(
		Boolean,
	);
	const shareAreaParts = [
		hasArea ? `متراژ: ${toPersianDigits(data.area)} متر` : null,
		hasBuiltArea ? `زیربنا: ${toPersianDigits(data.builtArea)} متر` : null,
		hasRooms ? `${toPersianDigits(data.rooms)} اتاق` : null,
	].filter(Boolean);

	const shareText = [
		`🏡 ${dealTypeLabel} ${propertyTypeLabel}: ${data.title}`,
		`📍 موقعیت: ${locationText}`,
		shareAreaParts.length > 0 ? `📐 ${shareAreaParts.join(" | ")}` : null,
		shareSpecs.length > 0 ? `🏢 مشخصات: ${shareSpecs.join(" | ")}` : null,
		features.length > 0 ? `✨ امکانات: ${features.join("، ")}` : null,
		data.additionalFeatures?.documentStatus
			? `📄 وضعیت سند: ${data.additionalFeatures.documentStatus}`
			: null,
		`💰 ${priceDetail}`,
		data.status !== "موجود" ? `📌 وضعیت: ${data.status}` : null,
		`🔑 کد ملک: ${property.id}`,
		`\n🔗 جزئیات بیشتر و تصاویر:\n${fullUrl}`,
	]
		.filter(Boolean)
		.join("\n");

	const starterMessage = `سلام، در رابطه با این ملک پیام می‌دهم:
کد آگهی: ${property.id}
عنوان: ${data.title}
${priceDetail}
لینک آگهی: ${fullUrl}`;

	return {
		propertyTypeLabel,
		dealTypeLabel,
		description,
		shareText,
		starterMessage,
		specsFlags: { hasArea, hasBuiltArea, hasRooms, hasFloor, hasYearBuilt },
	};
}
```

---

## توابع تبدیل و فرمت‌بندی اعداد (`src/utils/numbers.ts`)

```ts
/**
 * توابع کمکی برای تبدیل و فرمت‌بندی اعداد به ارقام فارسی و انگلیسی
 */

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/**
 * تبدیل تمامی ارقام انگلیسی و عربی یک متن یا عدد به ارقام فارسی
 */
export function toPersianDigits(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[0-9]/g, (char) => PERSIAN_DIGITS[Number(char)] ?? char)
		.replace(
			/[٠-٩]/g,
			(char) => PERSIAN_DIGITS[ARABIC_DIGITS.indexOf(char)] ?? char,
		);
}

/**
 * تبدیل کلیه ارقام فارسی و عربی به ارقام انگلیسی (مناسب محاسبات و ذخیره‌سازی)
 */
export function toEnglishDigits(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	return value
		.toString()
		.replace(/[۰-۹]/g, (char) => PERSIAN_DIGITS.indexOf(char).toString())
		.replace(/[٠-٩]/g, (char) => ARABIC_DIGITS.indexOf(char).toString());
}

/**
 * فرمت‌بندی اعداد با جداکننده ۳ رقمی و تبدیل به ارقام فارسی
 */
export function formatPersianNumber(
	value: number | string | null | undefined,
): string {
	if (value === null || value === undefined || value === "") return "";
	const cleanStr = toEnglishDigits(value).replace(/[^\d.-]/g, "");
	if (!cleanStr) return "";
	const num = Number(cleanStr);
	if (isNaN(num)) return "";
	return new Intl.NumberFormat("fa-IR").format(num);
}

/**
 * فرمت‌بندی مبلغ به تومان با ارقام فارسی
 */
export function formatPersianPrice(
	value: number | string | null | undefined,
	fallback = "توافقی",
): string {
	if (value === null || value === undefined || value === 0 || value === "0")
		return fallback;
	return formatPersianNumber(value);
}
```

---

## توابع مدیریت هشدارها (`src/utils/alert.ts`)

```ts
import Swal from "sweetalert2";

// 1. تنظیمات پاپ‌آپ پیش‌فرض (Modal)
export const Modal = Swal.mixin({
	customClass: {
		popup: "swal2-custom-popup",
	},
	reverseButtons: true,
	showClass: {
		popup: "animate__animated animate__fadeInDown animate__faster",
	},
	hideClass: {
		popup: "animate__animated animate__fadeOutUp animate__faster",
	},
});

// 2. تنظیمات نوتیفیکیشن‌های کوچک (Toast)
export const Toast = Swal.mixin({
	toast: true,
	position: "top",
	showConfirmButton: false,
	timer: 3000,
	timerProgressBar: true,
	didOpen: (toast) => {
		toast.onmouseenter = Swal.stopTimer;
		toast.onmouseleave = Swal.resumeTimer;
	},
});

// 3. صدور خود Swal برای مواقعی که نیاز به کاستومایز کامل دارید
export default Swal;
```

---

## `src/data/property.ts`

```ts
// src/data/property.ts
import { type CollectionEntry, getCollection } from "astro:content";

/**
 * گرفتن تمام آگهی‌های معتبر و فعال
 * املاک «فروخته‌شده» و «اجاره‌رفته» تحت هیچ شرایطی در فرانت لود نمی‌شوند
 */
export async function getAllProperties(): Promise<
	CollectionEntry<"properties">[]
> {
	return await getCollection("properties", ({ data }) => {
		return data.status === "موجود";
	});
}

/** مرتب‌سازی بر اساس تاریخ (جدیدترین‌ها) */
export function sortPropertiesByDate(
	properties: CollectionEntry<"properties">[],
) {
	return properties.sort(
		(a, b) => b.data.publishDate.getTime() - a.data.publishDate.getTime(),
	);
}

/** استخراج تمام ترکیب‌های یکتای (استان/شهر/نوع‌معامله/نوع‌ملک) برای ساخت صفحات استاتیک */
export function getUniquePropertyPaths(
	properties: CollectionEntry<"properties">[],
) {
	const paths = new Set<string>();

	properties.forEach((prop) => {
		const { region, deal, propertyType } = prop.data;
		// ساخت یک کلید یکتا برای جلوگیری از مسیرهای تکراری
		paths.add(
			`${region.province}|${region.city}|${deal.discriminant}|${propertyType}`,
		);
	});

	return Array.from(paths).map((path) => {
		const [province, city, discriminant, propertyType] = path.split("|");
		return {
			province: province as string,
			city: city as string,
			discriminant: discriminant as string,
			propertyType: propertyType as string,
		};
	});
}
```

---

## کامپوننت آماده دکمه (`src/components/ui/Button.astro`)

```astro
---
import { Icon } from "astro-icon/components";
import { cn } from "../../utils/cn";

interface Props {
	href?: string;
	variant?: "primary" | "secondary";
	class?: string;
	icon?: string;
	type?: "button" | "submit" | "reset";
	[x: string]: any; // برای پشتیبانی از سایر اتریبیوت‌ها مثل target="_blank"
}

const {
	href,
	variant = "primary",
	class: className = "",
	icon,
	type = "button",
	...rest
} = Astro.props;

// استایل‌های مشترک بین هر دو دکمه (بهینه‌سازی شده برای موبایل با ابعاد و پدینگ کمتر)
const baseStyles =
	"inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-4 py-2 sm:px-6 sm:py-2.5 md:px-8 md:py-3 text-xs sm:text-sm md:text-base font-semibold sm:font-bold whitespace-nowrap shadow-md transition-all hover:shadow-lg active:scale-95 w-fit self-center sm:self-auto sm:w-auto";

// استایل‌های اختصاصی هر نوع
const variants = {
	primary: "bg-accent hover:bg-accent/90 text-bg",
	secondary: "bg-background text-accent-2 hover:bg-brand-secondary/90",
};

// ترکیب ایمن کلاس‌ها با پشتیبانی از بازنویسی کلاس‌های ورودی
const combinedClasses = cn(baseStyles, variants[variant], className);

// استایل درون‌خطی که برای دکمه ثانویه در نظر گرفته بودید
const inlineStyle =
	variant === "secondary"
		? "background-color: var(--color-global-bg) !important;"
		: "";
---

{
	href ? (
		<a href={href} class={combinedClasses} style={inlineStyle} {...rest}>
			{icon && <Icon name={icon} class="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />}
			<slot />
		</a>
	) : (
		<button type={type} class={combinedClasses} style={inlineStyle} {...rest}>
			{icon && <Icon name={icon} class="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />}
			<slot />
		</button>
	)
}
```
