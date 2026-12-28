import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { errorEvent, reportError } from '#adapters/errors/report.ts';
import { hasLanguages, inLocale, localeOf, preferredLocale } from '#ui/i18n/locale.ts';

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

// A person who arrives from outside the site, by a link or by typing the address, and whose
// browser prefers Spanish, is sent to the Spanish address of the page. Inside the site nobody is
// moved: the links keep the language, and the way to the other language has to work. A browser
// that does not say where a request comes from is left where it asked to be, so it can never be
// sent back from the language it just picked.
function spanishAddress(event: Parameters<Handle>[0]['event']): string | null {
  const { request, url } = event;
  if (request.method !== 'GET' || request.headers.get('sec-fetch-dest') !== 'document') return null;
  const from = request.headers.get('sec-fetch-site');
  if (from !== 'none' && from !== 'cross-site') return null;
  if (!hasLanguages(url.pathname) || localeOf(url.pathname) !== 'en') return null;
  if (preferredLocale(request.headers.get('accept-language')) !== 'es') return null;
  return `${inLocale(url.pathname, 'es')}${url.search}`;
}

// What spanishAddress looks at. Both answers of an address say it, so a cache never mixes them.
const VARY = 'accept-language, sec-fetch-dest, sec-fetch-site';

// Every answer says not to guess its type, so an image that is not one is never run as a page;
// asks the browser to come back only over HTTPS; sends no referrer to the sites it links to; and
// turns off what the site never uses. The content security policy of the pages is set in
// vite.config.ts, where SvelteKit adds its nonces; what is not a page gets one that lets nothing
// load. The files the host serves without asking us get the same from vercel.json.
export const handle: Handle = async ({ event, resolve }) => {
  const spanish = spanishAddress(event);
  const response = spanish
    ? new Response(null, { status: 307, headers: { location: spanish } })
    : await resolve(event, {
        // The page as written says English; the Spanish one says so in its first tag.
        transformPageChunk: ({ html }) =>
          html.replace('<html lang="en">', `<html lang="${localeOf(event.url.pathname)}">`),
      });
  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('strict-transport-security', 'max-age=31536000');
  response.headers.set('referrer-policy', 'no-referrer');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  const isPage = response.headers.get('content-type')?.startsWith('text/html');
  if (!isPage && !response.headers.has('content-security-policy')) {
    response.headers.set('content-security-policy', "default-src 'none'; frame-ancestors 'none'");
  }
  const { pathname } = event.url;
  if (hasLanguages(pathname) && localeOf(pathname) === 'en') response.headers.append('vary', VARY);
  return response;
};
