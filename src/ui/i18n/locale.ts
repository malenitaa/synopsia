export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'locale';

const isLocale = (x: string | undefined): x is Locale => LOCALES.some((l) => l === x);

/**
 * An explicit choice wins. Without one, the first language the browser prefers that we have,
 * reading Accept-Language by its q weights. Otherwise English.
 */
export function pickLocale(chosen: string | undefined, acceptLanguage: string | null): Locale {
  if (isLocale(chosen)) return chosen;
  const preferred = (acceptLanguage ?? '')
    .split(',')
    .map((part) => {
      const [tag = '', ...params] = part.trim().split(';');
      const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
      const weight = q === undefined ? 1 : Number(q.slice(2));
      return {
        language: tag.toLowerCase().split('-')[0],
        weight: Number.isNaN(weight) ? 0 : weight,
      };
    })
    .filter((p) => p.weight > 0)
    .sort((a, b) => b.weight - a.weight);
  for (const { language } of preferred) if (isLocale(language)) return language;
  return DEFAULT_LOCALE;
}
