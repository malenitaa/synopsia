import { answerPhoto } from '../../../../../composition.server.ts';
import type { RequestHandler } from './$types';

// The photo is passed on from TMDB so that the person's browser never asks TMDB for anything.
// The request carries the Wikidata id of one person and nothing about who is asking.
export const GET: RequestHandler = async ({ params }) => {
  const photo = await answerPhoto(params.id);
  if (!photo) return new Response(null, { status: 404 });
  return new Response(photo.bytes, {
    headers: {
      'content-type': photo.type,
      // Opened on its own, the image can run nothing.
      'content-security-policy': "default-src 'none'; sandbox",
      // A person keeps their photo a long while: the browser and the host's cache keep it.
      'cache-control': 'public, max-age=86400, s-maxage=2592000',
    },
  });
};
