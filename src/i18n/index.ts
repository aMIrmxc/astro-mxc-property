import { lang, type SiteLang } from "@/data/settings";
import { fa } from "./fa";
import { en } from "./en";
import type { TranslationSchema } from "./types";

export type { TranslationSchema };

const dictionaries: Record<SiteLang, TranslationSchema> = {
	fa,
	en,
};

export function getTranslations(targetLang: SiteLang = lang): TranslationSchema {
	return dictionaries[targetLang] ?? fa;
}

export const t: TranslationSchema = getTranslations(lang);
