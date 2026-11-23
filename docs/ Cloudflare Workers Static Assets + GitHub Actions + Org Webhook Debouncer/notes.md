برای تغییرات دیتای مشتریان، Webhook Debouncer کافی است.
 هر زمان هم که هسته (astro-mxc-property) یا property-client-configs را آپدیت کردید، یک‌بار به‌صورت دستی از تب Actions با target_repo خالی (workflow_dispatch) همه مشتریان را بیلد کنید (یا بعداً روی ریپوی هسته یک webhook به mxc-builder وصل کنید).

 فیلد cfWorker و آدرس *.workers.dev برای مشتریان تست/بدون دامنه:
اگر مشتری هنوز دامنه ندارد ("domain": "")، در کد فعلی siteUrl خالی می‌شود که باعث می‌شود @astrojs/sitemap و astro-robots-txt در بیلد خطا/هشدار بدهند و لینک‌های canonical/OG/اشتراک‌گذاری ناقص شوند.
راه‌حل: فیلد cfWorker را در clientConfigs.json و همچنین workersSubdomain (ساب‌دامین اختصاصی اکانت کلادفلر شما، مثلاً your-name.workers.dev) را در ریشه clientConfigs.json قرار دهید. اگر domain خالی بود، اسکریپت به‌طور خودکار https://<cfWorker>.<workersSubdomain> را به عنوان siteUrl می‌سازد و برای این سایت‌ها noindexPaths: ["/"] می‌گذارید تا سایت تست در گوگل ایندکس نشود.
برای مشتریانی که دامنه اصلی دارند، اگر workers_dev: false باشد (و فقط برای تست یا زمانی که workersDev: true است فعال شود)، دیگر نسخه تکراری سایت روی *.workers.dev توسط گوگل ایندکس نمی‌شود.

بله؛ چند باگ واقعی (از دست رفتن بیلد، حلقه retry بی‌پایان، حذف کش تصاویر، کنسل شدن دیسپچ‌های در صف) و چند نقطه مبهم پیدا کردم. منطق state machine جدید را شبیه‌سازی و تست کردم (debounce، سقف ۶۰ دقیقه، backoff، push حین دیسپچ، full rebuild) و YAML نهایی را هم validate کردم.




## توکن‌ها و سکرت‌ها (دقیقاً همین‌ها را بساز)

همه PATها از نوع **Fine-grained** با انقضای حداکثر یک سال (یادآور چرخش بگذار). در Settings سازمان kcproperty → Personal access tokens، دسترسی fine-grained را Allow کن.

| نام | نوع | Resource owner | محدوده ریپو | دسترسی |
|---|---|---|---|---|
| `CORE_TOKEN` | Fine-grained PAT | `aMIrmxc` | فقط `astro-mxc-property` + `property-client-configs` | Contents: Read-only |
| `CLIENT_CONFIGS_TOKEN` | اختیاری | — | اگر CORE_TOKEN هر دو ریپوی بالا را پوشش دهد، لازم نیست | — |
| `CLIENT_READ_TOKEN` | Fine-grained PAT | `kcproperty` | **All repositories** (پوشش مشتریان آینده) | Contents: Read-only |
| `GH_DISPATCH_TOKEN` | Fine-grained PAT | `kcproperty` | فقط `mxc-builder` | Actions: Read and write |
| `CLOUDFLARE_API_TOKEN` | Account API Token | اکانت کلادفلر | — | Workers Scripts: Edit |
| `CLOUDFLARE_ACCOUNT_ID` | Secret | — | — | Account ID |
| `WORKERS_SUBDOMAIN` | **Variable** (نه secret) در ریپوی mxc-builder | — | — | ساب‌دامین workers.dev اکانت |

`CORE_TOKEN` و `CLIENT_READ_TOKEN` را نمی‌توان در یک PAT ادغام کرد چون resource owner متفاوت دارند. توکن CMS هر مشتری هم: fine-grained با owner=kcproperty، فقط همان یک ریپو، Contents: Read and write (برای workflow ساده، Pull requests لازم نیست) [[30]]. توکن classic با scope `repo` به مشتری نده.

## چک‌لیست راه‌اندازی (به همین ترتیب)

1. ساب‌دامین workers.dev اکانت را در داشبورد کلادفلر ثبت کن؛ همان را در variable `WORKERS_SUBDOMAIN` ریپوی mxc-builder بگذار.
2. سکرت‌های جدول بالا را در `kcproperty/mxc-builder` ثبت کن.
3. در ریپوی تریگر: `openssl rand -hex 32` برای وبهوک؛ سپس `wrangler secret put WEBHOOK_SECRET`، `wrangler secret put GH_DISPATCH_TOKEN` و `wrangler deploy`.
4. یک‌بار workflow را دستی با ورودی خالی اجرا کن تا Workerهای مشتریان ساخته شوند؛ آدرس‌های workers.dev را چک کن.
5. برای هر مشتری: دامنه را از پروژه Pages جدا کن → به Worker جدید Custom Domain متصل کن.
6. وبهوک‌ها (هر سه با همان Secret، Content type = `application/json`، فقط Push، SSL روشن): org-level روی `kcproperty` (All repositories) + ریپویی روی `aMIrmxc/astro-mxc-property` و `aMIrmxc/property-client-configs`.
7. تست end-to-end: یک کامیت CMS → بعد از ۱۰ دقیقه debounce باید run شروع شود. push به خود mxc-builder عمداً ignore می‌شود (حلقه خودتریگر نداریم).
8. مستندات/پروژه‌های Pages را به‌عنوان fallback نگه دار. اگر دیسپچی بعد از ۸ تلاش drop شد (لاگ Worker را ببین)، با `workflow_dispatch` دستی جبران کن.






### ۱. آیا از کلادفلر فقط برای نمایش Static Assets استفاده می‌شود؟

**برای سایت‌های مشتریان: بله، ۱۰۰٪ استاتیک است.**
- تمام سایت هر مشتری (`HTML`، `CSS`، `JS`، فونت‌ها، تصاویر بهینه‌شده و پنل `/admin/` سولتیا) به‌صورت فایل استاتیک روی **Cloudflare Workers Static Assets** سرو می‌شود (بدون هیچ کد سرور یا SSR).
- چون فایل `wrangler.jsonc` سایت مشتریان فقط بخش `assets` دارد و کد اسکریپت `main` ندارد، سرو کردن فایل‌های استاتیک و صفحه `404.html` در کلادفلر **رایگان و با پهنای باند و درخواستِ استاتیک نامحدود** انجام می‌شود.
- کلادفلر علاوه بر این، SSL رایگان، CDN و اتصال دامنه اختصاصی (`Custom Domains`) را هم روی همین سایت‌ها مدیریت می‌کند.

**تنها بخش سروری (فقط برای خودِ شما، نه سایت مشتریان):**
- ورکر `mxc-build-trigger` به همراه Durable Object (`BuildDebouncer`) است که در گام ۴ می‌سازیم؛ این ورکر فقط برای دریافت وبهوک گیت‌هاب، صبر ۱۰ دقیقه‌ای (Debounce) و صدا زدن GitHub Actions استفاده می‌شود (این هم روی پلن رایگان Workers قابل اجراست).

---

### ۲.در clientConfigs اگر `"cfWorker": ""` و `"domain": ""` باشد یا  کلیدهای cfWorker و domain اصلاً نوشته نشوند چه می‌شود؟

#### الف) وقتی `"cfWorker": ""` باشد:
- در ورک‌فلو خطای توقف نمی‌دهد؛ چون `""` خالی است، به سراغ **نام پیش‌فرض (`fallbackWorker`)** می‌رود که از اسم ریپو بعد از `/` ساخته می‌شود.
- یعنی برای `"repo": "kcproperty/client-1"` با `"cfWorker": ""`، ورکر با نام **`client-1`** ساخته می‌شود و یک پیام هشدار (`⚠️`) در لاگ بیلد چاپ می‌شود.
- **ریسک این حالت:** اگر نام ریپوها تکراری یا عمومی باشد (مثلاً `demo`) یا بعداً `cfWorker` را پر کنید، یک Worker جدید ساخته می‌شود و Worker قبلی به همراه دامنه‌های متصلش یتیم می‌ماند. **پس همیشه از همان ابتدا `cfWorker` را صریح و یکتا (مثل `"kcproperty-client-1"`) پر کنید.**

#### ب) وقتی `"domain": ""` باشد:
- هیچ خطایی نمی‌دهد و سایت با موفقیت برای حالت **تست/پیش از خرید دامنه** بیلد و دیپلوی می‌شود!
- اسکریپت `resolve-client-config.mjs` می‌بیند `domain` خالی است، پس با استفاده از `WORKERS_SUBDOMAIN` به‌طور خودکار `siteUrl` را برابر با آدرس عمومی ورکر قرار می‌دهد:
  `https://<workerName>.<WORKERS_SUBDOMAIN>.workers.dev`
- به این ترتیب `canonical`، `og:url`، `sitemap` و دکمه‌های اشتراک‌گذاری همگی با آدرس `workers.dev` سالم کار می‌کنند.
- **نکته سئو برای سایت تست:** اگر `"domain": ""` است و نمی‌خواهید گوگل آدرس `workers.dev` را ایندکس کند، در تنظیمات همان مشتری `"noindexPaths": ["/"]` بگذارید تا `robots.txt` روی `Disallow: /` تنظیم شود.

---
