import { en } from './i18n/en.ts';
import { es } from './i18n/es.ts';
import { inLocale, type Locale } from './i18n/locale.ts';

/**
 * The address search engines should keep for every page. It is fixed, not taken from the
 * request, so a preview deployment never names itself as the page to index.
 */
export const SITE_URL = 'https://synopsia.vercel.app';

const KEYWORDS: Record<Locale, string[]> = {
  en: [
    'Letterboxd',
    'Letterboxd export',
    'film taste compatibility',
    'compare Letterboxd profiles',
    'film recommendations',
    'random film from watchlist',
    'similar films',
    'IMDb export',
  ],
  es: [
    'Letterboxd',
    'export de Letterboxd',
    'compatibilidad Letterboxd',
    'comparar gustos de cine',
    'recomendaciones de películas',
    'qué película ver',
    'película al azar de la watchlist',
    'películas parecidas',
    'cartelera de Buenos Aires',
  ],
};

/** What the site is, for search engines, as schema.org data, in the language of its page. */
export function siteJsonLd(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'synopsia',
    url: `${SITE_URL}${inLocale('/', locale)}`,
    description: { en, es }[locale].home.metaDescription,
    inLanguage: locale,
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    keywords: KEYWORDS[locale].join(', '),
  };
}
