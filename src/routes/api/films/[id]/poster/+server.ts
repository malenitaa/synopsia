import { answerPoster } from '../../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The poster is passed on from TMDB so that the person's browser never asks TMDB for anything.
// The request carries the id of one film and nothing about the person asking.
export const GET: RequestHandler = async ({ params }) => {
  const poster = await answerPoster(params.id);
  if (!poster) return new Response(null, { status: 404 });
  return new Response(poster.bytes, {
    headers: {
      'content-type': poster.type,
      // Opened on its own, the image can run nothing.
      'content-security-policy': "default-src 'none'; sandbox",
      // A film keeps its poster: the browser and the host's cache keep it for a month.
      'cache-control': 'public, max-age=86400, s-maxage=2592000',
    },
  });
};
