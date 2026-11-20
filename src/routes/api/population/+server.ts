import { answerReferencePopulation } from '../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The same answer for everyone: the request carries nothing about the person asking.
export const GET: RequestHandler = async () => {
  const answer = await answerReferencePopulation();
  return Response.json(answer.body, {
    status: answer.status,
    headers: answer.status === 200 ? { 'cache-control': 'public, max-age=86400' } : {},
  });
};
