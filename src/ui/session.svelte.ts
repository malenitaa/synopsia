import type { FilmRecognition } from '#domain/film-recognition.ts';
import type { History } from '#domain/history.ts';
import { recognizeFilmsOf } from '../composition.ts';

/** How the lookup of your films in the catalog went. */
export type Recognition =
  | { status: 'looking' }
  | { status: 'done'; films: FilmRecognition }
  | { status: 'unavailable' };

// The history lives only in the memory of the tab: on reload it is gone, on purpose.
// It is only written from the browser; the server never touches it.
export const session = $state<{ history: History | null; recognition: Recognition | null }>({
  history: null,
  recognition: null,
});

let lookups = 0;

/** Keeps your history for the other tools and looks its films up in the catalog. */
export async function bringMyHistory(history: History): Promise<void> {
  session.history = history;
  session.recognition = { status: 'looking' };
  const lookup = ++lookups;
  const recognition = await recognizeFilmsOf(history);
  // A newer export may have been read while this one was being looked up: the newest wins.
  if (lookup !== lookups) return;
  session.recognition = recognition.ok
    ? { status: 'done', films: recognition.value }
    : { status: 'unavailable' };
}
