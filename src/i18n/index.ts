// The studio's interface language. Strings are written in English in the components and looked up here by that
// English text; a string with no translation shows in English. Changing the language reloads the page, so labels
// computed once (module constants) follow it too.
import { RU } from './ru.ts';
import { UK } from './uk.ts';

export type Lang = 'en' | 'uk' | 'ru';
export const LANGS: { id: Lang; name: string }[] = [
  { id: 'en', name: 'English' },
  { id: 'uk', name: 'Українська' },
  { id: 'ru', name: 'Русский' },
];

const KEY = 'ems.lang';

function readLang(): Lang {
  try {
    const val = localStorage.getItem(KEY);
    return val === 'uk' ? 'uk' : val === 'ru' ? 'ru' : 'en';
  } catch {
    return 'en';
  }
}

export const lang: Lang = typeof window === 'undefined' ? 'en' : readLang();
if (typeof document !== 'undefined') document.documentElement.lang = lang;

const DICTS: Record<Lang, Record<string, string> | null> = { en: null, ru: RU, uk: UK };

/** The interface text for this English text; {name} placeholders are filled from vars. */
export function tr(en: string, vars?: Record<string, string | number>): string {
  const text = DICTS[lang]?.[en] ?? en;
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

export function setLang(next: Lang) {
  if (next === lang) return;
  try { localStorage.setItem(KEY, next); } catch { /* kept for this page only */ }
  location.reload();
}
