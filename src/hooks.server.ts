import type { HandleServerError } from '@sveltejs/kit/hooks';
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
