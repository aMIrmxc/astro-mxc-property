# Astro MXC Property 

> **فارسی‌زبان هستید؟** برای مطالعه راهنمای کامل راه‌اندازی، مدیریت فایل‌ها و استقرار روی Cloudflare Pages به زبان فارسی، فایل **[README.fa.md](./README.fa.md)** را بخوانید.

A static, Jamstack-first real estate listing website template built with **Astro** for real estate agencies and property consultants. Agencies can customize their branding, configure their domain, manage listings and site content through **Sveltia CMS** (`/admin`), and deploy globally to **Cloudflare Pages**.

> **Note on Persian literals**: This template's storefront is Persian/RTL by default, and some data values in the repository are literal Persian strings (e.g., a listing's `status`). Wherever such a value appears below, an English translation is given in parentheses — you never need to read Persian to follow this guide.

> **🔧 Where are the site settings?** All technical/deployment settings (domain, repository, language, currency, SEO indexing, property limits) now live in a single TypeScript file: **`src/site.config.ts`** — the *single source of truth* consumed by `astro.config.ts`, `src/data/settings.ts`, and `scripts/apply-Config.js`. See [Initial Setup & Configuration](#initial-setup--configuration-start-here) for the full field reference. Editorial content (agency name, contact info, branding colors, agents, pages) remains in `data/*.json` and is editable from the CMS.

---

## Key Features

- **Static & Jamstack Architecture**: Pre-rendered static HTML with zero runtime backend or database overhead.
- **Turnkey Sveltia CMS Panel (`/admin`)**:
  - Manage **Property Listings** (`content/properties/`), **Consultants/Agents** (`data/agents.json`), **FAQ & About Pages** (`data/pages/`), and **Agency Info & Theme Colors** (`data/info.json`) directly from the browser.
  - **Client-side image optimization** built into Sveltia CMS: raster and HEIC uploads (up to 10 MB) are automatically resized (`1920x1920`), converted to `webp` (quality `80`), and co-located with each property folder; SVGs are automatically optimized.
  - Table view, preset filters (Available, Sold or Rented, Featured, Sale, Rent & Mortgage, No Image, No Coordinates, etc.), grouping, and Excel-like bulk editing (`status`, `pinned`, `agent`, `indexInSearch`).
  - Automatic `squash_merges` with Persian commit messages per action.
- **Centralized Site Configuration (`src/site.config.ts`)**:
  - All deployment/technical settings — `repo`, `domain`, `siteUrl`, `lang`, `currency`, `noindexPaths`, `maxAllowedProperties`, `date` — live in one typed TypeScript file instead of scattered configs or environment variables.
  - `src/data/settings.ts` reads and normalizes it (domain cleanup, `siteUrl` fallbacks, RTL detection) and exposes ready-to-use exports to layouts, pages, and `astro.config.ts`.
  - Fully type-checked against the `SiteConfig` interface in `src/types.ts` — invalid values are caught at build time, not at runtime.
- **Smart Real Estate Data Model**:
  - Supports **Sale** and **Rent / Mortgage** deal types, with automatic full-mortgage detection when `monthlyRent` is `0`.
  - Configurable price currency via `siteConfig.currency`: **Toman** (default) or **Dollar** (`$`), applied automatically across all price formatting utilities.
  - Property types: **Apartment**, **Villa**, and **Commercial/Office**.
  - Only listings whose `status` is set to "available" are published to the storefront; listings marked as "sold" or "rented" are automatically excluded from frontend pages. (The underlying data stores these statuses in Persian, but you can manage them entirely through the CMS status dropdown — no need to know the raw values.)
  - Automatic SEO category routes by **Province / City / Deal Type / Property Type** (`/[province]/c/[city]/[discriminant]/[propertyType]/`).
- **Static Full-Text Search**: Built-in **Pagefind** indexing across published property pages (`properties/*/*.html`).
- **Persian / RTL Real Estate UX**:
  - Self-hosted **Vazirmatn** fonts (`public/fonts/vazirmatn/`).
  - Automatic Persian digits & readable price formatting (short-scale "million / billion Toman" wording, or `$` when `currency: "dollar"`).
  - Jalali (Shamsi) date picker (`@majidh1/jalalidatepicker`).
  - Interactive galleries (`swiper`, `glightbox`), map coordinates support, Instagram video links, and pre-filled WhatsApp / Telegram / Bale inquiry links per consultant or agency.
- **Automated Build-Time Config Injection (`scripts/apply-Config.js`)**:
  - Automatically injects `repo` from `src/site.config.ts` into `dist/admin/config.yml`.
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
│   │   └── settings.ts          # Reads & normalizes src/site.config.ts
│   ├── layouts/                 # Base & PropertyDetails layouts
│   ├── pages/                   # Storefront & dynamic category routes
│   ├── site.config.ts           # Single source of truth: site & deployment settings (repo, domain, lang, currency, ...)
│   ├── styles/                  # Global, palette, typography & component styles
│   ├── types.ts                 # Shared types incl. the `SiteConfig` interface
│   └── utils/                   # Price formatting, Persian numbers, alerts, maps, etc.
├── keystatic.config.ts
├── package.json
└── pnpm-lock.yaml
```

**Configuration split at a glance:**

| Concern | Where it lives | How to change it |
| --- | --- | --- |
| Deployment/technical settings (`repo`, `domain`, `siteUrl`, `lang`, `currency`, `noindexPaths`, `maxAllowedProperties`, `date`) | `src/site.config.ts` | Edit the file → commit → redeploy |
| Agency content & branding (name, contact, socials, theme colors) | `data/info.json` | CMS (`/admin`) or direct edit |
| Consultants/agents | `data/agents.json` | CMS or direct edit |
| About / FAQ pages | `data/pages/` | CMS or direct edit |
| Property listings | `content/properties/` | CMS (`/admin`) |

---

## Prerequisites

- **Node.js** `22.12+` (LTS recommended for Astro 7 & Sharp)
- **pnpm** (`pnpm-lock.yaml` and `pnpm-workspace.yaml` are included)
- A **GitHub** account (hosts the site repository and stores CMS edits as Git commits)
- A **Cloudflare** account (for **Cloudflare Pages** hosting)

---

## Initial Setup & Configuration (Start Here)

Before running or deploying your website for the first time, follow these initial setup steps:

### 1. Replace Sample Settings in `src/site.config.ts`

All site/deployment settings are centralized in **`src/site.config.ts`** — they were previously scattered across other files, but this single typed TypeScript module is now the *single source of truth* for how the site is built and deployed. Open it and replace the existing sample values with your own details.
> **Note**: Values like `amlakparsi.ir` and `amirmxc/astro-mxc-property` in the starter config belong only to a **sample demo website** built with this project—be sure to replace them with your own repository and domain.

```ts
export const siteConfig: SiteConfig = {
	repo: "your-github-username/your-client-repo",
	domain: "your-domain.ir",
	lang: "fa",         // "fa" | "en"
	currency: "toman",  // "toman" | "dollar"
	noindexPaths: [],
	maxAllowedProperties: 10000,
	date: { options: { day: "numeric", month: "short", year: "numeric" } },
	// ...
};
```

> **Important**: The object is typed against the `SiteConfig` interface (`src/types.ts`), normalized at runtime by `src/data/settings.ts`, and imported directly by both `astro.config.ts` and `scripts/apply-Config.js` (via Node's type stripping, `node --experimental-strip-types`) during `postbuild`. No environment variables are needed for these settings—edit the file, commit, and redeploy.

Field reference (`src/data/settings.ts` & `scripts/apply-Config.js`):
- **`repo`** *(required for CMS)*: Your GitHub repository in `owner/repo` format. `apply-Config.js` automatically injects this into `dist/admin/config.yml` during build—you do **not** need to edit `backend.repo` in `public/admin/config.yml`.
- **`domain`**: Your agency domain without protocol (e.g., `your-domain.ir`). If present and not ending in `.workers.dev`, `apply-Config.js` writes `dist/CNAME`.
- **`workerName`**: Project/worker identifier (optional; useful when deploying to a Cloudflare Worker/`*.workers.dev` subdomain instead of a custom domain).
- **`siteUrl`**: Canonical HTTPS URL (`https://your-domain.ir`) used for sitemap, `robots.txt`, and `<link rel="canonical">`. Falls back to `https://<domain>` if omitted.
- **`lang`**: Interface language, `"fa"` (default, RTL) or `"en"` (LTR). Drives translations and Persian digit formatting.
- **`currency`**: Price display unit—`"toman"` (default, Persian "Toman" suffix) or `"dollar"` (prefix `$`). Applied automatically by all price formatting utilities (`src/utils/numbers.ts`).
- **`noindexPaths`**: Paths to block from search engines. Including `"/"` automatically sets `Disallow: /` in `robots.txt` and disables sitemap output (recommended for staging/preview URLs).
- **`maxAllowedProperties`**: Maximum number of property listings configured for the site (alias: `maxProperties`).
- **`date.options`**: `Intl.DateTimeFormatOptions` used to format dates across the site (see `src/utils/date.ts`).

### 2. Clean Up `content/properties/` (Keep at Least 1 Listing!)

The repository ships with sample demo listings inside `content/properties/`.
- Delete the demo property folders you don't want, **but keep at least one (1) sample listing folder** inside `content/properties/` whose `status` is set to "available" in its front matter (this is how the CMS stores an active listing).
- Keeping at least one listing ensures the initial Astro build and dev server run cleanly without empty-collection errors. Once your site is live (or running locally), you can edit or replace that remaining sample listing through `/admin`.

### 3. Customize Agency Info, Branding & Consultants (`data/`)

> Technical settings (domain, repo, language, currency, indexing) are **not** here—they live in `src/site.config.ts` (step 1). The files below hold editorial/content data that clients can also edit later from `/admin`.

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
- **`backend.repo`**: Left as placeholder `x` in source and automatically replaced with `src/site.config.ts`'s `repo` in `dist/admin/config.yml` during `postbuild`.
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
1. Complete the **Initial Setup & Configuration** steps above (`src/site.config.ts`, keep 1 listing in `content/properties/`, update `data/`).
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
   - `NODE_VERSION`: `22`
6. Click **Save and Deploy**.

> Cloudflare Pages will run `pnpm install` (including `sharp` rebuild) and `pnpm build` (which runs `astro build`, `scripts/apply-Config.js`, and `pagefind`), then publish `dist/`.

### Step 3: Set Up a Custom Domain
1. In your Cloudflare Pages project, open **Custom domains** → **Set up a custom domain**.
2. Add your agency's domain (e.g., `your-domain.ir`) and complete DNS setup in Cloudflare.
3. Confirm `src/site.config.ts` has:
   - `domain: "your-domain.ir"`
   - `siteUrl: "https://your-domain.ir"`
   - `noindexPaths: []`
   Commit & push if changed so `robots.txt` and `sitemap-index.xml` allow search engine indexing.

> **Staging / Test Deployments**: If deploying on a temporary `*.pages.dev` or `*.workers.dev` URL before attaching a custom domain, set `noindexPaths: ["/"]` in `src/site.config.ts` to prevent search engines from indexing the staging site.

### Step 4: Verify `/admin` (Sveltia CMS)
1. Open `https://your-domain.ir/admin`.
2. Inspect `https://your-domain.ir/admin/config.yml` if needed to confirm `backend.repo` matches your `src/site.config.ts` `repo` value.
3. Log in via GitHub (PAT or your configured OAuth `base_url`), create a test listing, and verify that:
   - Sveltia CMS commits the new `content/properties/<slug>/index.md` + `.webp` images to `main`.
   - Cloudflare Pages automatically triggers a rebuild and publishes the new listing.

---

## Configuration Quick Reference

Everything technical is driven by **`src/site.config.ts`** (`SiteConfig` in `src/types.ts`, normalized exports in `src/data/settings.ts`):

| You want to... | Change in `src/site.config.ts` | Propagates to |
| --- | --- | --- |
| Point the CMS at your repo | `repo` | `dist/admin/config.yml` (`backend.repo`) via `apply-Config.js` |
| Attach a custom domain | `domain` (+ optional `siteUrl`) | `dist/CNAME`, canonical URLs, sitemap, `robots.txt` |
| Switch price unit to dollars | `currency: "dollar"` | All price formatting (`src/utils/numbers.ts`) |
| Switch UI language / direction | `lang: "en"` | Translations & LTR layout (`isRtl` / `dir` in `settings.ts`) |
| Hide a staging site from Google | `noindexPaths: ["/"]` | `robots.txt` `Disallow: /` + sitemap disabled |
| Limit published listings | `maxAllowedProperties` | Property queries & CMS guidance |
| Customize date display | `date.options` | Date formatting (`src/utils/date.ts`) |

> **Tip**: After any change to `src/site.config.ts`, commit and push — Cloudflare Pages rebuilds automatically. There are no separate env vars or duplicated config files to keep in sync.

