import { page } from '$app/state';
import { en, type Messages } from './en.ts';
import { es } from './es.ts';
import { inLocale, type Locale, localeOf } from './locale.ts';

const CATALOGS: Record<Locale, Messages> = { en, es };

/**
 * The catalog every component reads its strings from, in the language of the address, and the
 * address of another page in that same language.
 */
export const useI18n = () => ({
  get locale(): Locale {
    return localeOf(page.url.pathname);
  },
  get t(): Messages {
    return CATALOGS[localeOf(page.url.pathname)];
  },
  href: (path: string): string => inLocale(path, localeOf(page.url.pathname)),
});
