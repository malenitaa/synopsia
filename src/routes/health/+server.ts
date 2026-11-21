import type { RequestHandler } from './$types';

// For the deploy smoke test and the container health check: it only says the server answers.
export const GET: RequestHandler = () =>
  new Response('ok', { headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });
