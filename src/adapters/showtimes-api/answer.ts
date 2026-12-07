// The server side of the showtimes: the same billboard for everyone. It receives nothing from
// the person asking.
import type { Billboard } from '#domain/showtimes.ts';

export type ShowtimesAnswer =
  | { status: 200; body: Billboard }
  | { status: 503; body: { error: 'showtimes-unavailable' } };

/** `billboard` is null when the source could not be read. */
export function answerShowtimes(billboard: Billboard | null): ShowtimesAnswer {
  return billboard
    ? { status: 200, body: billboard }
    : { status: 503, body: { error: 'showtimes-unavailable' } };
}
