// Requests to a service outside that never leave it: a redirect is followed only to the hosts the
// service is known to answer from, so no other host gets the request, nor the key it may carry,
// and what another host says is never taken for the service's.
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const MAX_REDIRECTS = 3;

/** Like `fetch`, for a GET. A redirect to any other host, or one too many, is thrown as an error. */
export async function fetchWithin(
  hosts: readonly string[],
  url: string,
  init: RequestInit,
  send: typeof fetch,
): Promise<Response> {
  let at = url;
  for (let redirects = 0; redirects <= MAX_REDIRECTS; redirects++) {
    const response = await send(at, { ...init, redirect: 'manual' });
    const to = response.headers.get('location');
    if (!REDIRECTS.has(response.status) || to === null) return response;
    await response.body?.cancel();
    const next = new URL(to, at);
    if (next.protocol !== 'https:' || !hosts.includes(next.host)) {
      throw new Error('redirected to another host');
    }
    at = next.href;
  }
  throw new Error('redirected too many times');
}
