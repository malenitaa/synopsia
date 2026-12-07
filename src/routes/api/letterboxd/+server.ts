import { answerLetterboxdFilmsPage } from '../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The person asks for a username and a page; the server reads that one public /films page.
// The username comes in the body, so it stays out of the address and of the logs, and the
// answer is not kept in a shared cache. The caller's address is used only to count pages.
export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const body = await request.json().catch(() => null);
  const answer = await answerLetterboxdFilmsPage(body, getClientAddress());
  return Response.json(answer.body, { status: answer.status });
};
