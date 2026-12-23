import type { Reroute } from '@sveltejs/kit/hooks';
import { hasLanguages, withoutLocale } from '#ui/i18n/locale.ts';

// The Spanish address of a page is served by the same page: its language is read from the
// address, so there is one set of pages and not one per language.
export const reroute: Reroute = ({ url }) => {
  if (hasLanguages(url.pathname)) return withoutLocale(url.pathname);
};
