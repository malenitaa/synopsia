import type { History } from '#domain/history.ts';

// The history lives only in the memory of the tab: on reload it is gone, on purpose.
// It is only written from the browser; the server never touches it.
export const session = $state<{ history: History | null }>({ history: null });
