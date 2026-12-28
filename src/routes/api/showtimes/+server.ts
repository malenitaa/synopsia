import { answerShowtimesOfTheWeek } from '../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The same answer for everyone, so the host's cache can keep it: Sitedigo is then read about
// once per half hour rather than once per visitor. A failure is kept for a minute, by the caches
// that keep a 503: Vercel's does not, and there the server's own wait is what spares the source.
export const GET: RequestHandler = async () => {
  const answer = await answerShowtimesOfTheWeek();
  return Response.json(answer.body, {
    status: answer.status,
    headers: {
      'cache-control':
        answer.status === 200
          ? 'public, max-age=600, s-maxage=1800, stale-while-revalidate=600'
          : 'public, max-age=0, s-maxage=60',
    },
  });
};
