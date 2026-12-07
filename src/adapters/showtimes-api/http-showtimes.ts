// The showtimes as the browser sees them: one request that carries nothing about the person.
import type { Showtimes } from '#ports/showtimes.ts';
import { readShowtimesResponse, SHOWTIMES_PATH } from './protocol.ts';

export function httpShowtimes(send: typeof fetch = fetch): Showtimes {
  return {
    async read() {
      try {
        const response = await send(SHOWTIMES_PATH);
        const read = response.ok ? readShowtimesResponse(await response.json()) : null;
        return read
          ? { ok: true, value: read }
          : { ok: false, error: { kind: 'showtimes-unavailable' } };
      } catch {
        return { ok: false, error: { kind: 'showtimes-unavailable' } };
      }
    },
  };
}
