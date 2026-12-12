// CSV as Letterboxd and IMDb write it: quotes only where needed, "" for a quote,
// CRLF or LF line endings, and sometimes a BOM at the start.
export function parseCsv(text: string): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const t = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;

  const closeRow = () => {
    row.push(field);
    if (row.length > 1 || row[0] !== '') rows.push(row);
    row = [];
    field = '';
  };

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (quoted) {
      if (c === '"' && t[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n') closeRow();
    else if (c === '\r') {
      if (t[i + 1] === '\n') i++;
      closeRow();
    } else field += c;
  }
  if (quoted) return null;
  if (field !== '' || row.length > 0) closeRow();
  return rows;
}

export type Table = { rows: Record<string, string>[] };

/** Builds rows by column name. Extra columns are ignored, so a minor format change does not break it. */
export function tableWithColumns(
  text: string,
  columns: readonly string[],
): { ok: true; table: Table } | { ok: false; missing: string[] } | { ok: false; unreadable: true } {
  const parsed = parseCsv(text);
  if (parsed === null) return { ok: false, unreadable: true };
  const [header = [], ...rest] = parsed;
  const missing = columns.filter((c) => !header.includes(c));
  if (missing.length > 0) return { ok: false, missing };
  const rows = rest.map((r) =>
    Object.fromEntries(columns.map((c) => [c, r[header.indexOf(c)] ?? ''])),
  );
  return { ok: true, table: { rows } };
}
