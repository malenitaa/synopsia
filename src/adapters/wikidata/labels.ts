// Reads the labels the Wikidata query service answers. A label is data, not instructions, and
// it is only ever shown as text.
import { tableWithColumns } from '../csv.ts';

const id = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1);

/** Each item with its English label, or its multilingual one; items with neither are left out. */
export function readLabels(csv: string): Map<string, string> {
  const answer = tableWithColumns(csv, ['f', 'label', 'any']);
  if (!answer.ok && 'unreadable' in answer) throw new Error(`labels: unclosed CSV quote`);
  if (!answer.ok) throw new Error(`labels: missing columns ${answer.missing.join(', ')}`);
  const labels = new Map<string, string>();
  for (const row of answer.table.rows) {
    const label = row.label || row.any;
    if (row.f && label) labels.set(id(row.f), label);
  }
  return labels;
}
