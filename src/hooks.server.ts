import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { errorEvent, reportError } from '#adapters/errors/report.ts';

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

// Every answer says not to guess its type, so an image that is not one is never run as a page;
// asks the browser to come back only over HTTPS; sends no referrer to the sites it links to; and turns off what the site never uses. The
// content security policy is set in vite.config.ts, where SvelteKit adds its nonces.
export const handle: Handle = async ({ event, resolve }) => {
  const response = await resolve(event);
  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('strict-transport-security', 'max-age=31536000');
  response.headers.set('referrer-policy', 'no-referrer');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  return response;
};
