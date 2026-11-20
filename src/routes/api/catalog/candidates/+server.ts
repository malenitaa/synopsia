import { answerCatalogCandidates } from '../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// Stateless: the body is read, answered and forgotten. It is never logged.
export const POST: RequestHandler = async ({ request }) => {
  let body: unknown = null;
  try {
    body = await request.json();
  } catch {
    // A body that is not JSON is answered as an invalid request.
  }
  const answer = await answerCatalogCandidates(body);
  return Response.json(answer.body, { status: answer.status });
};
