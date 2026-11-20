import { answerSimilarFilms } from '../../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The request carries the id of one film and nothing about the person asking. It is never
// logged.
export const GET: RequestHandler = async ({ params }) => {
  const answer = await answerSimilarFilms(params.id);
  return Response.json(answer.body, {
    status: answer.status,
    headers: answer.status === 200 ? { 'cache-control': 'public, max-age=86400' } : {},
  });
};
