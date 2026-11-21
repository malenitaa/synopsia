import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { errorEvent, reportError } from '#adapters/errors/report.ts';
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

// An unexpected error is reported without its text, which could quote a title or a file, and
// without the address asked for. The person gets a message that says nothing either. What
// the framework raises on purpose, such as a page that does not exist, is not a bug to report.
export const handleError: HandleServerError = (caught) => {
  if (caught.kind === 'framework' || caught.kind === 'validation') {
    return { message: caught.error.message };
  }
  reportError(errorEvent(caught.error, { route: caught.event.route.id, status: 500 }));
  return { message: 'Internal Error' };
};
