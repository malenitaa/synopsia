// Which language a page is in. It is read from the address and from nothing else: Spanish
// lives under /es, English everywhere else, so the site stores no choice and a shared link
// keeps its language.

export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];

const PREFIX = '/es';

export function localeOf(pathname: string): Locale {
  return pathname === PREFIX || pathname.startsWith(`${PREFIX}/`) ? 'es' : 'en';
}

/** The page an address shows, whatever its language. */
export function withoutLocale(pathname: string): string {
  if (localeOf(pathname) === 'en') return pathname;
  // One slash at the start, whatever came: a browser reads a link that starts with two as
  // another site.
  return pathname.slice(PREFIX.length).replace(/^\/*/, '/');
}

/** The address of the same page in a language. */
export function inLocale(pathname: string, locale: Locale): string {
  const page = withoutLocale(pathname);
  if (locale === 'en') return page;
  return page === '/' ? PREFIX : `${PREFIX}${page}`;
}

/**
 * The language a browser prefers among ours, from its Accept-Language. English when it names
 * neither, when it does not say, and when what it says cannot be read.
 */
export function preferredLocale(acceptLanguage: string | null): Locale {
  let best: Locale = 'en';
  let bestWeight = 0;
  for (const part of (acceptLanguage ?? '').split(',')) {
    const [tag = '', ...params] = part.trim().split(';');
    const language = tag.trim().toLowerCase().split('-')[0];
    const locale = LOCALES.find((l) => l === language);
    if (!locale) continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const weight = q === undefined ? 1 : Number(q.slice(2));
    if (Number.isFinite(weight) && weight > bestWeight) {
      best = locale;
      bestWeight = weight;
    }
  }
  return best;
}

/**
 * Whether an address is a page a person reads, which comes in each language. The endpoints the
 * pages call do not: they answer the same in any of them.
 */
export function hasLanguages(pathname: string): boolean {
  const page = withoutLocale(pathname);
  return page !== '/health' && page !== '/api' && !page.startsWith('/api/');
}
