import { answerShowtimesOfTheWeek } from '../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The same answer for everyone, so the host's cache can keep it: Sitedigo is then read about
// once per half hour rather than once per visitor.
export const GET: RequestHandler = async () => {
  const answer = await answerShowtimesOfTheWeek();
  return Response.json(answer.body, {
    status: answer.status,
    headers:
      answer.status === 200
        ? { 'cache-control': 'public, max-age=600, s-maxage=1800, stale-while-revalidate=600' }
        : {},
  });
};
