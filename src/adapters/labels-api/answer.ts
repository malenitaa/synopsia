// The server side of naming people: it is told some Wikidata ids and keeps nothing.
import { readLabelsRequest } from './protocol.ts';

export type LabelsAnswer =
  | { status: 200; body: { names: Record<string, string> } }
  | { status: 400; body: { error: 'invalid-request' } };

/** An id with no label is left out of the answer. */
export function answerLabels(
  body: unknown,
  label: (id: string) => string | undefined,
): LabelsAnswer {
  const ids = readLabelsRequest(body);
  if (!ids) return { status: 400, body: { error: 'invalid-request' } };
  const names: Record<string, string> = {};
  for (const id of ids) {
    const name = label(id);
    if (name !== undefined) names[id] = name;
  }
  return { status: 200, body: { names } };
}
