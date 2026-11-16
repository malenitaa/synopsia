import type { Handle } from '@sveltejs/kit/hooks';
import { LOCALE_COOKIE, pickLocale } from '#ui/i18n/locale.ts';

// The language is decided on the server so the first paint is already in it.
export const handle: Handle = async ({ event, resolve }) => {
  const locale = pickLocale(
    event.cookies.get(LOCALE_COOKIE),
    event.request.headers.get('accept-language'),
  );
  event.locals.locale = locale;
  // app.html ships lang="en"; the tag is rewritten to the language of this visit.
  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('<html lang="en">', `<html lang="${locale}">`),
  });
};
