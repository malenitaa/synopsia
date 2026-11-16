import { getContext, setContext } from 'svelte';
import { en, type Messages } from './en.ts';
import { es } from './es.ts';
import type { Locale } from './locale.ts';

const CATALOGS: Record<Locale, Messages> = { en, es };

/** The language of this visit. It lives in context, not in a module, so server requests never share it. */
class I18n {
  locale = $state<Locale>('en');

  constructor(locale: Locale) {
    this.locale = locale;
  }

  /** The catalog of the current language. */
  get t(): Messages {
    return CATALOGS[this.locale];
  }
}

const KEY = Symbol('i18n');

export const provideI18n = (locale: Locale): I18n => setContext(KEY, new I18n(locale));
export const useI18n = (): I18n => getContext<I18n>(KEY);
