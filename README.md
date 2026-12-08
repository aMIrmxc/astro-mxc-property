# Astro MXC Property 

> **فارسی‌زبان هستید؟** برای مطالعه راهنمای کامل راه‌اندازی، مدیریت فایل‌ها و استقرار روی Cloudflare Pages به زبان فارسی، فایل **[README.fa.md](./README.fa.md)** را بخوانید.

A static, Jamstack-first real estate listing website template built with **Astro** for real estate agencies and consultants (**مشاورین املاک**). Agencies can customize their branding, configure their domain, manage listings and site settings through **Sveltia CMS** (`/admin`), and deploy globally to **Cloudflare Pages**.

---

## Key Features

- **Static & Jamstack Architecture**: Pre-rendered static HTML with zero runtime backend or database overhead.
- **Turnkey Sveltia CMS Panel (`/admin`)**:
  - Manage **Property Listings** (`content/properties/`), **Consultants/Agents** (`data/agents.json`), **FAQ & About Pages** (`data/pages/`), and **Agency Info & Theme Colors** (`data/info.json`) directly from the browser.
  - **Client-side image optimization** built into Sveltia CMS: raster and HEIC uploads (up to 10 MB) are automatically resized (`1920x1920`), converted to `webp` (quality `80`), and co-located with each property folder; SVGs are automatically optimized.
  - Table view, preset filters (`موجود`, `فروخته/اجاره شده`, `ویژه`, `فروش`, `رهن و اجاره`, `بدون تصویر`, `بدون مختصات`, etc.), grouping, and Excel-like bulk editing (`status`, `pinned`, `agent`, `indexInSearch`).
  - Automatic `squash_merges` with Persian commit messages per action.
- **Smart Real Estate Data Model**:
  - Supports **Sale** (`فروش`) and **Rent / Mortgage** (`رهن و اجاره`, with automatic full-mortgage / `رهن کامل` detection when `monthlyRent` is `0`).
  - Property types: **Apartment** (`آپارتمان`), **Villa** (`ویلایی`), and **Commercial/Office** (`تجاری/اداری`).
  - Only listings with `status: "موجود"` are published to the storefront; `"فروخته شد"` and `"اجاره‌ شد"` listings are automatically excluded from frontend pages.
  - Automatic SEO category routes by **Province / City / Deal Type / Property Type** (`/[province]/c/[city]/[discriminant]/[propertyType]/`).
- **Static Full-Text Search**: Built-in **Pagefind** indexing across published property pages (`properties/*/*.html`).
- **Persian / RTL Real Estate UX**:
  - Self-hosted **Vazirmatn** fonts (`public/fonts/vazirmatn/`).
  - Automatic Persian digits & readable Toman formatting (`میلیون` / `میلیارد تومان`).
  - Jalali (Shamsi) date picker (`@majidh1/jalalidatepicker`).
  - Interactive galleries (`swiper`, `glightbox`), map coordinates support, Instagram video links, and pre-filled WhatsApp / Telegram / Bale inquiry links per consultant or agency.
- **Automated Build-Time Config Injection (`scripts/apply-Config.js`)**:
  - Automatically injects `repo` from `config.jsonc` into `dist/admin/config.yml`.
  - Automatically generates `dist/CNAME` for custom domains (while skipping `*.workers.dev` test domains).
- **SEO & Theme Customization**:
  - Configurable light/dark default theme and primary/secondary brand colors directly from the CMS (`data/info.json`).
  - Automatic `@astrojs/sitemap`, `astro-robots-txt` (with automatic `Disallow: /` when `"/"` is in `noindexPaths`), and `astro-webmanifest`.

---

## Tech Stack

- **Framework**: Astro `7.2.6`
- **Styling**: Tailwind CSS `4.3.2` (`@tailwindcss/vite`)
- **Interactivity**: Alpine.js `3.16.3` (`@alpinejs/collapse`, `@alpinejs/intersect`)
- **Search**: Pagefind `1.5.2`
- **Media & UI**: Sharp `0.34.5`, Swiper `14.2.0`, GLightbox `3.3.1`, SweetAlert2 `11.26.25`, CountUp.js, Astro Icon (`@iconify-json/mdi`)
- **CMS**: Sveltia CMS (`public/admin/`), Keystatic (`@keystatic/astro`), `decap-server`
- **Tooling**: TypeScript, Astro Check, Biome, Prettier

---

## Project Structure

```text
.
├── astro.config.ts              # Astro, integrations, sitemap & robots.txt configuration
├── config.jsonc                 # Client deployment config (valid JSON format required)
├── content/
│   └── properties/              # Property entries (<uuid_short>/index.md + local images)
├── data/
│   ├── agents.json              # Real estate consultants/agents
│   ├── info.json                # Agency metadata, contact, socials, default theme & colors
│   ├── images/                  # Site logo & hero assets
│   └── pages/                   # about.mdx & faq.json
├── public/
│   ├── admin/
│   │   ├── config.yml           # Sveltia CMS schema & GitHub backend config
│   │   └── index.html           # Sveltia CMS entry & custom widgets
│   ├── cities.json              # Iranian provinces & cities dataset
│   └── fonts/vazirmatn/         # Self-hosted Vazirmatn WOFF2 fonts
├── scripts/
│   └── apply-Config.js          # Post-build script: writes dist/CNAME & patches dist/admin/config.yml
├── src/
│   ├── components/              # UI, layout, search, map, gallery & property cards
│   ├── content.config.ts        # Zod schema for `properties` collection
│   ├── data/
│   │   ├── property.ts          # Active property queries & static path generators
│   │   └── settings.ts          # Parses & exports config.jsonc settings
│   ├── layouts/                 # Base & PropertyDetails layouts
│   ├── pages/                   # Storefront & dynamic category routes
│   ├── styles/                  # Global, palette, typography & component styles
│   └── utils/                   # Price formatting, Persian numbers, alerts, maps, etc.
├── keystatic.config.ts
├── package.json
└── pnpm-lock.yaml



---

## Prerequisites

- **Node.js** `20+` (LTS recommended for Astro 7 & Sharp)
- **pnpm** (`pnpm-lock.yaml` and `pnpm-workspace.yaml` are included)
- A **GitHub** account (hosts the site repository and stores CMS edits as Git commits)
- A **Cloudflare** account (for **Cloudflare Pages** hosting)

---

## Initial Setup & Configuration (Start Here)

Before running or deploying your website for the first time, follow these initial setup steps:

### 1. Replace Sample Settings in `config.jsonc`

Open `config.jsonc` in the root directory and replace the existing sample values with your own details.
> **Note**: Values like `amlakparsi.ir`, `amirmxc/astro-mxc-property`, and `mxc-client-1` in the starter `config.jsonc` belong only to a **sample demo website** built with this project—be sure to replace them with your own repository and domain.

```json
{
	"repo": "your-github-username/your-client-repo",
	"domain": "your-domain.ir",
	"workerName": "your-project-name",
	"siteUrl": "https://your-domain.ir",
	"noindexPaths": [],
	"maxAllowedProperties": 100000
}
```

> **Important**: Even though the file is named `config.jsonc`, `scripts/apply-Config.js` reads it with `JSON.parse()`. **Do not add comments or trailing commas** inside `config.jsonc`, or the post-build script will fail.

Field reference (`src/data/settings.ts` & `scripts/apply-Config.js`):
- **`repo`** *(required for CMS)*: Your GitHub repository in `owner/repo` format. `apply-Config.js` automatically injects this into `dist/admin/config.yml` during build—you do **not** need to edit `backend.repo` in `public/admin/config.yml`.
- **`domain`**: Your agency domain without protocol (e.g., `your-domain.ir`). If present and not ending in `.workers.dev`, `apply-Config.js` writes `dist/CNAME`.
- **`workerName`**: Project/worker identifier.
- **`siteUrl`**: Canonical HTTPS URL (`https://your-domain.ir`). Falls back to `https://<domain>` if omitted.
- **`noindexPaths`**: Paths to block from search engines. Including `"/"` automatically sets `Disallow: /` in `robots.txt` and disables sitemap output (recommended for staging/preview URLs).
- **`maxAllowedProperties`**: Maximum property limit configured for the site.

### 2. Clean Up `content/properties/` (Keep at Least 1 Listing!)

The repository ships with sample demo listings inside `content/properties/`.
- Delete the demo property folders you don't want, **but keep at least one (1) sample listing folder** inside `content/properties/` with `status: "موجود"`.
- Keeping at least one listing ensures the initial Astro build and dev server run cleanly without empty-collection errors. Once your site is live (or running locally), you can edit or replace that remaining sample listing through `/admin`.

### 3. Customize Agency Info, Branding & Consultants (`data/`)

Update the following files before your first deploy (you can also edit them later from `/admin`):
- **`data/info.json`**:
  - `siteMeta`: `title`, `description`, `phone`, `email`, `logo`, `heroImage`
  - `moreInfo`: `workingHours`, `shortAbout`, `address`, `mapCoordinates`
  - `social`: `telegram`, `whatsapp`, `bale`, `eitaa` (`pv` & `channel`), and `instagram.url`
  - `ui`: `defaultTheme` (`"light"` | `"dark"`) and `colors` (`brandPrimary`, `brandSecondary` for light and dark themes)
- **`data/agents.json`**: Consultant profiles (`id` using lowercase letters/numbers/hyphens, `name`, `phone`, `telegram`, `bale`, `whatsapp`). Properties with `agent: "default"` (or empty) automatically fall back to the main agency details from `data/info.json`.
- **`data/images/`**: Replace the sample logo (`data/images/logo/`) and hero image (`data/images/hero/`).
- **`data/pages/about.mdx` & `data/pages/faq.json`**: Customize the About Us and FAQ pages.

### 4. Review Sveltia CMS Settings (`public/admin/config.yml`)

- **`backend.branch`**: Defaults to `main`. If your GitHub default branch has another name, update `branch` in `public/admin/config.yml`.
- **`backend.repo`**: Left as placeholder `x` in source and automatically replaced with `config.jsonc`'s `repo` in `dist/admin/config.yml` during `postbuild`.
- **CMS Authentication**:
  - Out of the box, `public/admin/config.yml` uses `backend.name: github` without a custom OAuth `base_url`, allowing consultants to sign into `/admin` using a **GitHub Personal Access Token (PAT)** with repository write access.
  - If you want one-click **"Login with GitHub" OAuth** for non-technical clients, deploy a GitHub OAuth proxy (such as a Cloudflare Worker OAuth handler) and add `base_url: https://your-oauth-worker.example.com` under `backend:` in `public/admin/config.yml`.

---

## Local Development

1. **Install dependencies**
   ```bash
   pnpm install
   ```
   > `postinstall` automatically runs `npm rebuild sharp --force`.

2. **Run the development server**
   ```bash
   pnpm dev
   ```
   Open `http://localhost:4321` in your browser.

3. **Test the production build locally**
   ```bash
   pnpm build
   pnpm preview
   ```
   > `pnpm build` automatically triggers `postbuild`:
   > 1. `node scripts/apply-Config.js` (generates `dist/CNAME` if applicable and updates `backend.repo` in `dist/admin/config.yml`)
   > 2. `pagefind --site dist --glob "properties/*/*.html"` (builds the client-side search index in `dist/pagefind/`)

---

## Available Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `pnpm dev` | `astro dev` | Start local development server |
| `pnpm build` | `astro build` | Build static site + run `postbuild` (`apply-Config.js` & `pagefind`) |
| `pnpm preview` | `astro preview` | Preview production `dist/` output locally |
| `pnpm check` | `astro check && biome check` | Run Astro/TypeScript type checks and Biome linting |
| `pnpm lint` | `biome check --write` | Auto-fix lint and formatting issues with Biome |
| `pnpm format` | `prettier -w . --cache` | Format project files with Prettier |

---

## Deploying to Cloudflare Pages

### Step 1: Prepare & Push Your Repository
1. Complete the **Initial Setup & Configuration** steps above (`config.jsonc`, keep 1 listing in `content/properties/`, update `data/`).
2. Verify the build locally:
   ```bash
   pnpm check
   pnpm build
   ```
3. Push your changes to your GitHub repository (`main` branch).

### Step 2: Connect to Cloudflare Pages
1. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/).
2. Go to **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Select your GitHub account and choose your repository.
4. Enter the build configuration:
   - **Production branch**: `main`
   - **Framework preset**: `Astro` (or `None`)
   - **Build command**: `pnpm build`
   - **Build output directory**: `dist`
5. Under **Environment variables**, add:
   - `NODE_VERSION`: `20` (or `22`)
6. Click **Save and Deploy**.

> Cloudflare Pages will run `pnpm install` (including `sharp` rebuild) and `pnpm build` (which runs `astro build`, `scripts/apply-Config.js`, and `pagefind`), then publish `dist/`.

### Step 3: Set Up a Custom Domain
1. In your Cloudflare Pages project, open **Custom domains** → **Set up a custom domain**.
2. Add your agency's domain (e.g., `your-domain.ir`) and complete DNS setup in Cloudflare.
3. Confirm `config.jsonc` has:
   - `"domain": "your-domain.ir"`
   - `"siteUrl": "https://your-domain.ir"`
   - `"noindexPaths": []`
   Commit & push if changed so `robots.txt` and `sitemap-index.xml` allow search engine indexing.

> **Staging / Test Deployments**: If deploying on a temporary `*.pages.dev` or `*.workers.dev` URL before attaching a custom domain, set `"noindexPaths": ["/"]` in `config.jsonc` to prevent search engines from indexing the staging site.

### Step 4: Verify `/admin` (Sveltia CMS)
1. Open `https://your-domain.ir/admin`.
2. Inspect `https://your-domain.ir/admin/config.yml` if needed to confirm `backend.repo` matches your `config.jsonc` `repo` value.
3. Log in via GitHub (PAT or your configured OAuth `base_url`), create a test listing, and verify that:
   - Sveltia CMS commits the new `content/properties/<slug>/index.md` + `.webp` images to `main`.
   - Cloudflare Pages automatically triggers a rebuild and publishes the new listing.

