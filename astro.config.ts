import fs from "node:fs";

import alpinejs from "@astrojs/alpinejs";
import markdoc from "@astrojs/markdoc";
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";

import { satteri, satteriHeadingIdsPlugin } from "@astrojs/markdown-satteri";
import sitemap from "@astrojs/sitemap";
import tailwind from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";
import expressiveCode from "astro-expressive-code";
import icon from "astro-icon";
import robotsTxt from "astro-robots-txt";
import webmanifest from "astro-webmanifest";
import keystatic from "@keystatic/astro";

import { satteriAdmonitionsPlugin } from "./src/plugins/admonitions";
import { satteriGithubCardPlugin } from "./src/plugins/github-cards";
import {
    satteriAutolinkHeadingsPlugin,
    satteriExternalLinksPlugin,
    satteriFootnoteLabelPlugin,
    satteriReadingTimePlugin,
    satteriUnwrapImagesPlugin,
} from "./src/plugins/satteri";
import { expressiveCodeOptions } from "./src/site.config";
import { noindexPaths, siteUrl } from "@/data/settings";

const enableKeystatic = import.meta.env.DEV;
// const enableKeystatic = process.env.NODE_ENV === 'development';
const blockAllIndexing = Array.isArray(noindexPaths) && noindexPaths.includes("/");

// https://astro.build/config
export default defineConfig({
    site: siteUrl || undefined,

    image: {
        domains: ["webmention.io"],
    },

    integrations: [
        expressiveCode(expressiveCodeOptions),
        icon(),
        sitemap({
            filter: (page) => {
                if (!Array.isArray(noindexPaths) || noindexPaths.length === 0) return true;
                const pathname = new URL(page).pathname;
                return !noindexPaths.some((p: string) => pathname.startsWith(p));
            },
        }),
        mdx(),
        robotsTxt({
            sitemap: Boolean(siteUrl) && !blockAllIndexing,
            policy: blockAllIndexing
                ? [{ userAgent: "*", disallow: "/" }]
                : [{ userAgent: "*", allow: "/" }],
        }),

        webmanifest({
            // See:
            // https://github.com/alextim/astro-lib/blob/main/packages/astro-webmanifest/README.md
            name: "title",
            description: "description",
            icon: "public/logo.svg",

            icons: [
                {
                    src: "icons/apple-touch-icon.png",
                    sizes: "180x180",
                    type: "image/png",
                },
                {
                    src: "icons/icon-192.png",
                    sizes: "192x192",
                    type: "image/png",
                },
                {
                    src: "icons/icon-512.png",
                    sizes: "512x512",
                    type: "image/png",
                },
            ],

            start_url: "/",
            background_color: "#1d1f21",
            theme_color: "#2bbc8a",
            display: "standalone",

            config: {
                insertFaviconLinks: false,
                insertThemeColorMeta: false,
                insertManifestLink: false,
            },
        }),

        alpinejs({
            entrypoint: "/src/plugins/alpine.ts",
        }),

        ...(enableKeystatic ? [keystatic() , react() , markdoc() ] : []),
    ],

    markdown: {
        processor: satteri({
            features: {
                directive: true,
            },

            mdastPlugins: [
                satteriUnwrapImagesPlugin(),
                satteriReadingTimePlugin(),
                satteriGithubCardPlugin(),
                satteriAdmonitionsPlugin(),
            ],

            hastPlugins: [
                satteriHeadingIdsPlugin(),
                satteriAutolinkHeadingsPlugin(),
                satteriFootnoteLabelPlugin(),
                satteriExternalLinksPlugin(),
            ],
        }),
    },

    vite: {
        plugins: [
            tailwind(),
            rawFonts([".ttf", ".woff"]),
        ],
    },

    env: {
        schema: {
            WEBMENTION_API_KEY: envField.string({
                context: "server",
                access: "secret",
                optional: true,
            }),

            WEBMENTION_URL: envField.string({
                context: "client",
                access: "public",
                optional: true,
            }),

            WEBMENTION_PINGBACK: envField.string({
                context: "client",
                access: "public",
                optional: true,
            }),
        },
    },
});

function rawFonts(ext: string[]) {
    return {
        name: "vite-plugin-raw-fonts",

        transform(_: unknown, id: string) {
            if (!ext.some((extension) => id.endsWith(extension))) {
                return;
            }

            const buffer = fs.readFileSync(id);

            return {
                code: `export default ${JSON.stringify(buffer)}`,
                map: null,
                moduleType: "js",
            };
        },
    };
}