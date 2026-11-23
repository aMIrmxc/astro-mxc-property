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

<!-- AIC_CONTEXT_START -->
## ساختار پروژه

```text
.
  AGENTS.ci.md
  AGENTS.code.md
  astro.config.ts
  biome.json
  build-local.sh
  build.sh
  client.config.json
  content/
    properties/
      052xaarn7/
        0.jpg
        index.md
        placeholder.png
      08q5ht5/
        0.jpeg
        index.md
      09bomzrz0/
        0.jpeg
        index.md
        placeholder.png
      0fmkio51k/
        0.jpg
        index.md
        placeholder.png
      0h54okdnd/
        0.jpg
        index.md
        placeholder.png
      0n2oh4gap/
        0.jpeg
        index.md
        placeholder.png
      0osbetqb6/
        0.jpeg
        index.md
        placeholder.png
      0qz3podrj/
        0.jpeg
        index.md
        placeholder.png
      0ti5ypxr1/
        0.jpeg
        index.md
        placeholder.png
      0v2h4f5bt/
        0.jpeg
        index.md
        placeholder.png
      10h6srj5/
        0.jpg
        index.md
      10ueis3/
        0.webp
        index.md
      11b51pt/
        0.jpeg
        index.md
      13s6jfzo/
        0.jpg
        index.md
      14fxaxx4/
        0.jpg
        index.md
      1ckcig6jn/
        0.jpg
        index.md
        placeholder.png
      1hfpqgjnb/
        0.jpg
        index.md
        placeholder.png
      1hn8utg/
        0.jpg
        index.md
      1hz1iq7/
        0.jpg
        index.md
      1jlcl4u0s/
        0.jpeg
        index.md
      1m0xbtv/
        0.jpeg
        index.md
      1ngtwq36n/
        0.jpeg
        index.md
      1olc21f/
        0.jpeg
        index.md
      1orjlfyj/
        0.jpeg
        index.md
      1otybka/
        0.jpeg
        index.md
      ...
      zfdukrpw8/
        0.jpeg
        index.md
      zg0ahf5v/
        0.jpeg
        index.md
      zg4h1bit/
        0.jpeg
        index.md
      zgagtkc/
        0.jpeg
        index.md
      zgbc9hhv0/
        0.jpeg
        index.md
      zgrlu8l1/
        0.jpg
        index.md
      zi23lvc/
        0.jpg
        index.md
      zifb7r8aq/
        0.jpg
        index.md
      zj3jijk7/
        0.jpg
        index.md
      zk4ct12up/
        0.jpeg
        index.md
        placeholder.png
      zl1paffb7/
        0.jpeg
        index.md
      zlpnmuv/
        0.jpeg
        index.md
      zm3mx3n7/
        0.jpeg
        index.md
      zmyrzy11k/
        0.jpeg
        index.md
      zno4leagl/
        0.jpeg
        index.md
      zojnq2ig3/
        0.jpeg
        index.md
        placeholder.png
      zq1d3mx/
        0.jpeg
        index.md
      zr4l5itwi/
        0.jpeg
        index.md
      zrueszp4/
        0.jpeg
        index.md
      zsjyasw3/
        0.jpeg
        index.md
      ztq0gmt/
        0.jpeg
        index.md
      zuooiu58m/
        0.jpeg
        index.md
        placeholder.png
      zwkchop/
        0.jpeg
        index.md
      zxyhjn8/
        0.jpeg
        index.md
      zztniklq/
        0.jpg
        1.jpg
        2.jpg
        3.jpg
        index.md
  data/
    agents.json
    images/
      hero/
        h.jpg
        Screenshot_20260927_120049.C8tK8L_P.png
      logo/
        logo.svg
        Screenshot_20261018_204025.png
    info.json
    pages/
      about.mdx
      faq.json
      info/
  docs/
    Cloudflare pages ci .md
     Cloudflare Workers Static Assets + GitHub Actions + Org Webhook Debouncer/
      deploy-static-assets.yml
      index.js
      migrate guide.md
      notes.md
       wrangler.jsonc
  keystatic.config.ts
  package.json
  pnpm-lock.yaml
  pnpm-workspace.yaml
  properties/
  public/
    admin/
      config.yml
      index.html
    cities.json
    CNAME
    fonts/
      vazirmatn/
        Vazirmatn-Black.woff2
        Vazirmatn-Bold.woff2
        Vazirmatn-Light.woff2
        Vazirmatn-Medium.woff2
        Vazirmatn-Regular.woff2
    kc.png
    og-image.jpg
  scripts/
    apply-clientConfig.js
    assign-random-images.mjs
    create-properties.js
    find-created-date-from-slug-id.ts
    fix-amenities.mjs
    migrate-agents.mjs
    move-property-images.mjs
    resolve-client-config.mjs
  src/
    assets/
      image/
        amirmxc.png
        cover.png
        properties/
          0j3q2xm0o/
            images/
        test.jpeg
    components/
      AlpinePropertyCard.astro
      BaseHead.astro
      explore.astro
      FeaturedProperties.astro
      FormattedDate.astro
      LatestProperties.astro
      layout/
        Footer.astro
        Header.astro
      Paginator.astro
      PropertiesSection.astro
      property/
        PropertyFeatures.astro
        PropertyGallery.astro
        PropertyMap.astro
        PropertySidebar.astro
      PropertyCard.astro
      PropertyPagefind.astro
      SearchButton.astro
      SearchLogic.astro
      SkipLink.astro
      Slider.astro
      SocialList.astro
      TestAlert.astro
      TestWizardAlert.astro
      ThemeProvider.astro
      ThemeToggle.astro
      ToTopButton.astro
      ui/
        Button.astro
        CountUp.astro
        JalaliDatePick.astro
        SplitForm.astro
        TestForm.astro
    content.config.ts
    data/
      property.ts
      settings.ts
    env.d.ts
    icons/
      bale.svg
      eitaa.svg
    layouts/
      Base.astro
      PropertyDetails.astro
    pages/
      404.astro
      about.astro
      explore.astro
      faq.astro
      featured.astro
      index.astro
      latest.astro
      properties/
        index.astro
        [...slug].astro
      [province]/
        c/
          [city]/
            [discriminant]/
              [propertyType]/
                index.astro
    plugins/
      admonitions.ts
      alpine.ts
      github-cards.ts
      satteri.ts
    site.config.ts
    styles/
      blocks/
        hero.css
        search.css
      colorpalette.css
      components/
        admonition.css
        github-card.css
        jalalidatepicker.css
        sweetalert.css
      fonts.css
      global.css
      template.css
      typography.css
    types.ts
    utils/
      alert.ts
      cn.ts
      countUp.ts
      date.ts
      district.ts
      domElement.ts
      neighborhood.ts
      numbers.ts
      pagefind.ts
      propertySort.ts
      property.ts
      remark.ts
      siteAssets.ts
      webmentions.ts
  tailwind.config.ts
  tsconfig.json
```

## تنظیمات و وابستگی‌ها (`package.json`)

```json
{
	"name": "astro-mxc-property",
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
<!-- AIC_CONTEXT_END -->
