import { answerCandidateFilms } from '../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The same answer for everyone: the request says which part of the list it wants and carries
// nothing about the person asking.
export const GET: RequestHandler = async ({ url }) => {
  const answer = await answerCandidateFilms(Number(url.searchParams.get('part') ?? '0'));
  return Response.json(answer.body, {
    status: answer.status,
    headers: answer.status === 200 ? { 'cache-control': 'public, max-age=86400' } : {},
  });
};
