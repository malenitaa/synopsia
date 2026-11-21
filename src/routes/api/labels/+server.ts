import { answerLabelsOf } from '../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The ids come in the body: they say something about whose films they are, so they stay out
// of the address and of the logs.
export const POST: RequestHandler = async ({ request }) => {
  const body = await request.json().catch(() => null);
  const answer = await answerLabelsOf(body);
  return Response.json(answer.body, { status: answer.status });
};
