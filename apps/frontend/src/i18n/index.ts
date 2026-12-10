import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import { en } from './en';
import { es } from './es';

export type Lang = 'en' | 'es';
export const LANG_KEY = 'portfolio-lang';
export const languages: Lang[] = ['en', 'es'];

const isLang = (value: unknown): value is Lang => value === 'en' || value === 'es';

/** Saved choice, else the browser's language (any "es-*" is Spanish), else English. */
export function detectLang(): Lang {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage can be blocked; fall through to the browser language
  }
  const browser = typeof navigator === 'undefined' ? '' : (navigator.language ?? '');
  return browser.toLowerCase().startsWith('es') ? 'es' : 'en';
}

function syncDocument(lang: string) {
  if (typeof document !== 'undefined') document.documentElement.lang = lang;
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: detectLang(),
  fallbackLng: 'en',
  supportedLngs: languages,
  interpolation: { escapeValue: false },
  returnNull: false,
  react: { useSuspense: false },
});
syncDocument(i18n.language);
i18n.on('languageChanged', syncDocument);

/** Switches the language right away (no reload) and remembers it in this browser. */
export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(LANG_KEY, lang);
  } catch {
    // not persisted, still applied for this visit
  }
  void i18n.changeLanguage(lang);
}

/** Current language; components using it re-render when it changes. */
export function useLang(): Lang {
  const { i18n: instance } = useTranslation();
  return isLang(instance.resolvedLanguage) ? instance.resolvedLanguage : 'en';
}

export { i18n, useTranslation };
