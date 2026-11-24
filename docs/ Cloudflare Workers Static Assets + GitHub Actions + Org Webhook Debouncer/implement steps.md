بریم جلو. برای اینکه همه چیز بدون خطا و قابل تست پیش برود، پیاده‌سازی را در **۶ گامِ پشت‌سرهم** انجام می‌دهیم:

1. **گام ۱:** آماده‌سازی ریپوی هسته (`astro-mxc-property`) و تنظیمات (`property-client-configs`)
2. **گام ۲:** ساخت توکن‌ها و سکرت‌ها (GitHub + Cloudflare)
3. **گام ۳:** ساخت و راه‌اندازی ریپوی بیلدر (`kcproperty/mxc-builder`) و **اولین تست بیلد و دیپلوی دستی**
4. **گام ۴:** دیپلوی ورکر تریگر (`property-build-trigger`) روی Cloudflare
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








### گام ۴: دیپلوی ورکر تریگر (`property-build-trigger`) روی کلادفلر

یک پوشه روی سیستم خودتان بسازید (و در صورت تمایل در یک ریپوی Private روی اکانت `aMIrmxc` هم نگه دارید) با این دو فایل:
- `src/index.js` (نسخه نهایی که با `_withStorageLock` و `WEBHOOK_COMMITS_LIMIT = 20` در پیام قبل دادم)
- `wrangler.jsonc` (نسخه نهایی با `durable_objects` و `migrations`)

سپس داخل همان پوشه به ترتیب زیر عمل کنید:

1. **لاگین به کلادفلر (اگر قبلاً لاگین نیستید):**
   ```bash
   npx wrangler@4 login
   ```

2. **ابتدا دیپلوی اولیه ورکر** *(مهم: در کلادفلر قبل از اولین دیپلوی نمی‌توان `secret put` زد)*:
   ```bash
   npx wrangler@4 deploy
   ```

3. **ثبت دو سکرت روی ورکر:**
   ```bash
   npx wrangler@4 secret put WEBHOOK_SECRET
   # همان رشته openssl rand -hex 32 را وارد کنید

   npx wrangler@4 secret put GH_DISPATCH_TOKEN
   # همان توکن Actions: Read and write روی kcproperty/mxc-builder را وارد کنید
   ```

4. **تست سریع بالا بودن ورکر:**
   آدرس زیر را در مرورگر یا ترمینال باز کنید:
   ```bash
   curl https://property-build-trigger.<WORKERS_SUBDOMAIN>.workers.dev
   ```
   باید عبارت `property-build-trigger is running` برگردد.

هر زمان ورکر بالا آمد و خروجی `property-build-trigger is running` را گرفتید، بفرمایید تا برویم سراغ **گام ۵ (تنظیم وبهوک‌ها و تست خودکار Push → Build → Deploy)**.



عالیه! ورکر تریگر آماده است.

---

### گام ۵: تنظیم وبهوک‌ها و تست خودکار Push تا Deploy

حالا باید **۳ وبهوک** را دقیقاً با یک Payload URL و یک `WEBHOOK_SECRET` ثبت کنید:

- **Payload URL:** `https://property-build-trigger.<WORKERS_SUBDOMAIN>.workers.dev`
- **Content type:** حتماً **`application/json`** *(پیش‌فرض گیت‌هاب روی form-urlencoded است؛ حتماً تغییرش دهید)*
- **Secret:** همان `WEBHOOK_SECRET`
- **SSL verification:** روشن (`Enable SSL verification`)
- **Events:** فقط **`Just the push event.`**
- **Active:** تیک‌خورده

#### ۱. وبهوک سازمان `kcproperty` (پوشش خودکار همه مشتریان فعلی و آینده)
- مسیر: `https://github.com/organizations/kcproperty/settings/hooks` → `Add webhook`
- مقادیر بالا را وارد و ذخیره کنید.

چون سازمان نیست باید روی تک تک  ریپو های client-1 و.. بروی و این وبهوک را ثبت کنی 



#### ۲. وبهوک ریپوی هسته (`aMIrmxc/astro-mxc-property`)
- مسیر: `https://github.com/aMIrmxc/astro-mxc-property/settings/hooks` → `Add webhook`
- مقادیر بالا را وارد و ذخیره کنید *(با هر پوش روی هسته، همه مشتریان به‌صورت کامل بیلد می‌شوند)*.

---

#### ۴. بررسی اولیه (`ping`) و تست واقعی
1. بعد از ساخت هر ۳ وبهوک، وارد تب **`Recent Deliveries`** همان وبهوک شوید؛ روی رویداد `ping` باید پاسخ **`200`** (`Pong`) را ببینید.
2. حالا یک تغییر کوچک داخل `content/` یا `data/` ریپوی `kcproperty/client-1` پوش کنید (یا یک آگهی تستی در پنل ذخیره کنید).
3. در `Recent Deliveries` وبهوک سازمان `kcproperty`، باید درخواست `push` با وضعیت **`202`** و متن زیر را ببینید:
   `Debounced build scheduled for kcproperty/client-1`
4. **۱۰ دقیقه صبر کنید** (پنجره Debounce)؛ پس از ۱۰ دقیقه در تب **`Actions`** ریپوی `kcproperty/mxc-builder` باید ورک‌فلو به‌طور خودکار با `target_repo: kcproperty/client-1` اجرا و دیپلوی شود.
   *(در بخش `Observability / Logs` ورکر `property-build-trigger` در داشبورد کلادفلر هم می‌توانید لاگ `Dispatched kcproperty/client-1 (HTTP 204)` را ببینید.)*

نتیجه `ping` و تست واقعی را که گرفتید بفرمایید تا برویم سراغ **گام ۶ (انتقال امن دامنه از Cloudflare Pages به Worker جدید)**.





عالی! فقط مطمئن شوید URL هر ۳ وبهوک در گیت‌هاب هم دقیقاً روی `https://property-build-trigger.<WORKERS_SUBDOMAIN>.workers.dev` تنظیم شده و روی `ping` پاسخ `200` گرفته باشد.

---

### گام ۶: انتقال دامنه از Cloudflare Pages به Worker جدید

برای هر مشتری (مثلاً `amlakparsi.ir`) مراحل زیر را به ترتیب انجام دهید تا کمترین قطعی (فقط چند ثانیه) رخ دهد:

#### ۱. اطمینان قبل از انتقال
قبل از دست زدن به دامنه، نسخه Worker را باز و چک کنید:
- `https://kcproperty-client-1.<WORKERS_SUBDOMAIN>.workers.dev`
- `https://kcproperty-client-1.<WORKERS_SUBDOMAIN>.workers.dev/admin/`
- مطمئن شوید تصاویر، فونت‌ها، صفحه `404` و پنل Sveltia درست لود می‌شوند.

#### ۲. جدا کردن دامنه از Cloudflare Pages
1. وارد داشبورد Cloudflare → **Workers & Pages** شوید و پروژه **Pages** فعلیِ `amlakparsi.ir` را باز کنید.
2. وارد تب **Custom domains** شوید و دامنه `amlakparsi.ir` (و `www` در صورت وجود) را **Remove** کنید.
   *(نگران نباشید؛ پروژه Pages و آدرس `*.pages.dev` به‌عنوان راهکار ثانویه/بکاپ سر جایش باقی می‌ماند.)*
3. وارد بخش **DNS → Records** دامنه `amlakparsi.ir` شوید؛ اگر رکورد `CNAME` یا `A/AAAA` قدیمی مربوط به `*.pages.dev` برای روت (`@`) یا `www` باقی مانده بود، آن را پاک کنید تا هنگام اتصال به Worker تداخل ندهد.

#### ۳. اتصال دامنه به Worker جدید
1. در داشبورد Cloudflare → **Workers & Pages**، ورکر **`kcproperty-client-1`** را باز کنید.
2. وارد تب **Settings** → بخش **Domains & Routes** شوید و روی **Add → Custom domain** بزنید.
3. دامنه `amlakparsi.ir` را وارد و ثبت کنید *(اگر `www.amlakparsi.ir` هم دارید، آن را هم به‌عنوان Custom Domain اضافه کنید یا با Redirect Rule به دامنه اصلی هدایت کنید)*.
4. ظرف چند ثانیه تا ۱–۲ دقیقه گواهی SSL صادر و وضعیت دامنه **Active** می‌شود.

#### ۴. تست نهایی روی دامنه اصلی
- باز کردن `https://amlakparsi.ir`
- بررسی `https://amlakparsi.ir/sitemap-index.xml` و `https://amlakparsi.ir/robots.txt`
- باز کردن `https://amlakparsi.ir/admin/` و لاگین با توکن Fine-grained PAT اختصاصی مشتری (`kcproperty/client-1`) برای اطمینان از خواندن و ذخیره در ریپوی جدید.

---

### خلاصه روال اضافه کردن مشتری جدید از این به بعد
1. ساخت ریپوی Private با نام `kcproperty/client-N` (فقط شامل پوشه‌های `content/` و `data/`).
2. ساخت یک Fine-grained PAT برای مشتری روی سازمان `kcproperty` با دسترسی `Contents: Read and write` **فقط روی `kcproperty/client-N`** و تحویل آن به مشتری برای پنل `/admin/`.
3. اضافه کردن تنظیمات مشتری با `cfWorker` یکتا در `aMIrmxc/property-client-configs/clientConfigs.json` (در دوران تست بدون دامنه، `"domain": ""` و `"noindexPaths": ["/"]` بگذارید).
4. پس از پوش روی `clientConfigs.json`، سایت به‌طور خودکار بیلد و روی `https://<cfWorker>.<WORKERS_SUBDOMAIN>.workers.dev` دیپلوی می‌شود و پس از خرید دامنه، فقط کافی است `domain` را در `clientConfigs.json` پر کرده و Custom Domain را از داشبورد کلادفلر متصل کنید.





