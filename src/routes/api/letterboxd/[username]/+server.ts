import { answerLetterboxdFilmsPage } from '../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The person asks for a username and a page; the server reads that one public /films page.
// The username is not logged, here or anywhere.
export const GET: RequestHandler = async ({ params, url }) => {
  const answer = await answerLetterboxdFilmsPage(
    params.username,
    Number(url.searchParams.get('page') ?? '1'),
  );
  return Response.json(answer.body, {
    status: answer.status,
    // The same page of the same profile is not read from Letterboxd again for an hour.
    headers: answer.status === 200 ? { 'cache-control': 'public, max-age=3600' } : {},
  });
};
