// Names for the people a comparison shows, as the browser sees it. Without them the people
// are left out of the page rather than shown as bare ids.
import { LABELS_PATH, readLabelsResponse } from './protocol.ts';

export function httpLabels(send: typeof fetch = fetch) {
  return {
    async names(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
      if (ids.length === 0) return new Map();
      try {
        const response = await send(LABELS_PATH, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ids }),
        });
        return (response.ok ? readLabelsResponse(await response.json()) : null) ?? new Map();
      } catch {
        return new Map();
      }
    },
  };
}
