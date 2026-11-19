در پنل کلادفلر (Cloudflare Pages / Workers & Pages)، به مسیر زیر بروید:

**`Workers & Pages` ← انتخاب پروژه مشتری ← `Settings` ← `Variables and Secrets` (یا `Build` / `Environment variables`)**

و برای **هر دو محیط `Production` و `Preview`** متغیرهای زیر را تنظیم کنید:

---

### ۱. متغیرهای ضروری (Required)

| نام متغیر | نوع (Type) | مقدار نمونه | توضیح |
| :--- | :--- | :--- | :--- |
| **`CORE_TOKEN`** | **Secret (Encrypt)** | `github_pat_...` | توکن گیت‌هاب (Fine-grained PAT با دسترسی فقط خواندنی `Contents: Read`) برای کلون کردن ریپوی `aMIrmxc/astro-mxc-property`. |
| **`CLIENT_REPO`** | Text (Plaintext) | `kcproperty/client-1` | شناسه دقیق ریپوی همین مشتری؛ باید دقیقاً با مقدار `"repo"` داخل فایل `clientConfigs.json` یکی باشد. |

---

### ۲. متغیر پیشنهادی برای امنیت بیشتر (اختیاری)

| نام متغیر | نوع (Type) | مقدار نمونه | توضیح |
| :--- | :--- | :--- | :--- |
| **`CLIENT_CONFIGS_TOKEN`** | **Secret (Encrypt)** | `github_pat_...` | توکن جداگانه با دسترسی `Contents: Read` **فقط** به ریپوی `aMIrmxc/property-client-configs`. اگر تعریفش نکنید، اسکریپت به‌طور خودکار از `CORE_TOKEN` استفاده می‌کند (به شرطی که `CORE_TOKEN` به هر دو ریپو دسترسی داشته باشد). |

---

### ۳. متغیرهای اختیاری (فقط در صورت تغییر نام پیش‌فرض‌ها)

- **`NODE_VERSION`**: پیشنهاد می‌شود روی `22` تنظیم شود تا با Astro 7 سازگار باشد.
- **`CLIENT_CONFIGS_FILE`**: فقط اگر نام فایل JSON داخل `property-client-configs` چیزی غیر از `clientConfigs.json` / `client-configs.json` / `configs.json` / `config.json` باشد (مثلاً `my-clients.json`).
- **`CORE_REPO_URL`**: فقط اگر آدرس ریپوی هسته تغییر کرده باشد (پیش‌فرض: `https://github.com/aMIrmxc/astro-mxc-property.git`).
- **`CLIENT_CONFIGS_REPO_URL`**: فقط اگر آدرس ریپوی تنظیمات تغییر کرده باشد (پیش‌فرض: `https://github.com/aMIrmxc/property-client-configs.git`).

---

### ۴. تنظیمات بخش Build در داشبورد کلادفلر

در بخش **`Settings` ← `Build & deployments`** مقادیر زیر را قرار دهید (که مشتری به آن دسترسی ندارد):

- **Build command:**
  ```bash
  rm -rf .core_temp && git clone --quiet --depth 1 "https://x-access-token:${CORE_TOKEN}@github.com/aMIrmxc/astro-mxc-property.git" .core_temp && CORE_PRECLONED=1 bash .core_temp/build.sh
  ```
- **Build output directory:**
  ```text
  dist
  ```

> **نکته امنیتی مهم:** حتماً نوع `CORE_TOKEN` و `CLIENT_CONFIGS_TOKEN` را روی **Secret / Encrypt** بگذارید و مطمئن شوید دسترسی توکن در گیت‌هاب فقط **`Contents: Read-only`** باشد تا هیچ امکان تغییر یا Push نداشته باشد.

---

### Commit Message

```text
docs(deploy): document Cloudflare environment variables and build command for 3-tier setup
```


---




اگر خود کلاد فلر به 
مثلا به Git repository
kcproperty/client-1 وصل باشد

لازم به وارد کردن CLIENT_REPO نیست؟


به‌طور خلاصه: **در اکثر مواقع نیاز نیست، اما بهتر است یک‌بار در لاگ اولین بیلد تست کنید.**

در `build.sh` که برایتان نوشتیم، این بخش قرار دارد:

```bash
CLIENT_REPO="${CLIENT_REPO:-${TENANT_REPO:-}}"
if [ -z "$CLIENT_REPO" ]; then
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    ORIGIN_URL="$(git config --get remote.origin.url || true)"
    CLIENT_REPO="$(echo "$ORIGIN_URL" | sed -E 's#(https?://([^@]+@)?github\.com/|git@github\.com:)##; s#\.git$##; s#^/+##')"
  fi
fi
```

### چه زمانی خودکار تشخیص داده می‌شود؟
اگر کلادفلر (Pages یا Workers Builds) هنگام اتصال به `kcproperty/client-1` پوشه `.git` را همراه با آدرس `origin` گیت‌هاب کلون کند، اسکریپت به‌صورت خودکار مقدار `kcproperty/client-1` را استخراج می‌کند و **نیازی به ست کردن `CLIENT_REPO` نیست**.

### چه زمانی باید دستی ست شود؟
در دو حالت زیر ممکن است تشخیص خودکار کار نکند که در آن صورت باید `CLIENT_REPO` را در کلادفلر وارد کنید:
1. محیط بیلد کلادفلر پوشه `.git` را حذف کند یا آدرس `origin` را به شکل داخلی/بدون `github.com/owner/repo` ست کند.
2. بیلد را از طریق یک GitHub Action مرکزی روی ریپوی دیگر اجرا کنید (نه داخل ریپوی خود مشتری).

### چطور مطمئن شوید؟
یک‌بار بیلد را **بدون `CLIENT_REPO`** اجرا کنید و لاگ کلادفلر را ببینید:
- اگر خط `🏷️ مشتری هدف: kcproperty/client-1` چاپ شد و بیلد پیش رفت، یعنی کلادفلر آدرس `origin` را دارد و **برای هیچ‌کدام از مشتریان نیاز به وارد کردن `CLIENT_REPO` ندارید**.
- اگر خطای `متغیر CLIENT_REPO تنظیم نشده و از git origin نیز قابل تشخیص نیست` داد، آن زمان فقط همین یک متغیر را اضافه کنید.

> **از نظر امنیتی چطور؟**
> مشتری نمی‌تواند داخل کدهای ریپو فایل `.git/config` یا `remote.origin.url` را دستکاری کند (پوشه `.git` توسط گیت‌هاب/کلادفلر ساخته می‌شود و در کامیت‌ها ذخیره نمی‌شود)، پس تشخیص خودکار از `origin` کاملاً امن است.

---

### Commit Message

```text
docs(deploy): clarify automatic CLIENT_REPO detection from git origin on Cloudflare
```