import type { Config } from "tailwindcss";

export default {
	plugins: [require("@tailwindcss/typography")],
	theme: {
		extend: {
			// ✅ تعریف خانواده فونت سفارشی
			fontFamily: {
				sans: ["Vazirmatn", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
				// اگر بخواهید فونت انگلیسی جداگانه‌ای داشته باشید:
				en: ["Inter", "system-ui", "sans-serif"],
			},

			typography: () => ({
				DEFAULT: {
					css: {
						// ✅ تنظیم فونت برای محتوای prose
						fontFamily: "Vazirmatn, sans-serif",
						a: {
							textUnderlineOffset: "4px",
							textDecoration: "none",
							color: "var(--color-link)",
							"&:hover": {
								textDecoration: "underline",
							},
						},
						blockquote: {
							borderLeftWidth: "0",
							borderRightWidth: "4px", // راست‌چین برای بلاک‌کوت فارسی
							borderRightColor: "var(--color-accent)",
							paddingRight: "1rem",
							backgroundColor: "rgba(0,0,0,0.03)",
							padding: "1rem",
							borderRadius: "0.5rem",
							fontStyle: "normal",
						},
						code: {
							backgroundColor: "rgba(0,0,0,0.05)",
							padding: "0.2rem 0.4rem",
							borderRadius: "0.25rem",
							fontWeight: "normal",
						},
						"code::before": { content: '""' },
						"code::after": { content: '""' },
						kbd: {
							"&:where([data-theme='dark'], [data-theme='dark'] *)": {
								background: "var(--color-global-text)",
							},
						},
						hr: {
							borderTopStyle: "solid",
							borderColor: "var(--color-muted)",
							opacity: "0.3",
						},
						strong: {
							fontWeight: "800",
						},
						/* Table */
						"tbody tr": {
							borderBottomWidth: "1px",
							borderColor: "rgba(0,0,0,0.1)",
						},
						"thead th": {
							borderBottom: "2px solid rgba(0,0,0,0.1)",
							fontWeight: "800",
						},
						".expressive-code, .admonition, .github-card": {
							marginTop: "calc(var(--spacing)*4)",
							marginBottom: "calc(var(--spacing)*4)",
						},
					},
				},
			}),
		},
	},
} satisfies Config;
