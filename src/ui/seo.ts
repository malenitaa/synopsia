import { en } from './i18n/en.ts';

/**
 * The address search engines should keep for every page. It is fixed, not taken from the
 * request, so a preview deployment never names itself as the page to index.
 */
export const SITE_URL = 'https://synopsia.vercel.app';

/**
 * What the site is, for search engines, as schema.org data. The site is in English only, so
 * Spanish appears only here, as a name and terms a search in Spanish can match; there is no
 * Spanish page to point to.
 */
export function siteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'synopsia',
    alternateName: 'synopsia: compatibilidad de gustos de cine y recomendaciones de películas',
    url: `${SITE_URL}/`,
    description: en.home.metaDescription,
    inLanguage: 'en',
    applicationCategory: 'EntertainmentApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    keywords: [
      'Letterboxd',
      'Letterboxd export',
      'film taste compatibility',
      'compare Letterboxd profiles',
      'film recommendations',
      'random film from watchlist',
      'similar films',
      'IMDb export',
      'compatibilidad Letterboxd',
      'comparar gustos de cine',
      'recomendaciones de películas',
      'qué película ver',
      'película al azar de la watchlist',
      'películas parecidas',
    ].join(', '),
  };
}
