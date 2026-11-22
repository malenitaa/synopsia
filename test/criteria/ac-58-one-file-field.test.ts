import { readFileSync } from 'node:fs';
import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildCode } from '#adapters/profile-code/profile-code.ts';
import { chosenFiles, type DroppedEntry, droppedFiles } from '#ui/brought-files.ts';
import { en } from '#ui/i18n/en.ts';
import { importErrorMessage } from '#ui/messages.ts';
import { type BroughtFile, readBroughtFiles } from '../../src/composition.ts';
import { fixtureFiles } from '../fakes/fixture-export.ts';

const bytes = (s: string) => new TextEncoder().encode(s);
const FOLDER = 'letterboxd-someone-2026-01-01-00-00-utc/';
// The copies of the diary that Letterboxd leaves in deleted/ and orphaned/ must not count.
const STRAY_DIARY =
  'Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\r\n' +
  '2025-02-01,Borrada,2001,https://boxd.it/zZ1,1,Yes,,2025-02-01\r\n';

function unzippedFolder(): Map<string, Uint8Array> {
  const files = fixtureFiles(FOLDER);
  files.set(`${FOLDER}deleted/diary.csv`, bytes(STRAY_DIARY));
  files.set(`${FOLDER}orphaned/diary.csv`, bytes(STRAY_DIARY));
  return files;
}

const zipFile = (): BroughtFile => ({
  path: 'letterboxd-someone-2026-01-01-00-00-utc.zip',
  bytes: zipSync(Object.fromEntries(fixtureFiles(FOLDER))),
});
const imdbFile = (): BroughtFile => ({
  path: 'ratings.csv',
  bytes: new Uint8Array(readFileSync('test/fixtures/imdb/ratings.csv')),
});

// A folder dropped on the page, as the browser hands it: entries that are read with callbacks.
function folderEntry(files: Map<string, Uint8Array>): DroppedEntry {
  type Node = { dirs: Map<string, Node>; files: Map<string, Uint8Array> };
  const root: Node = { dirs: new Map(), files: new Map() };
  for (const [path, content] of files) {
    const parts = path.split('/');
    const name = parts.pop() ?? '';
    let node = root;
    for (const part of parts) {
      if (!node.dirs.has(part)) node.dirs.set(part, { dirs: new Map(), files: new Map() });
      node = node.dirs.get(part) as Node;
    }
    node.files.set(name, content);
  }
  const entry = (node: Node, fullPath: string): DroppedEntry => {
    const children: DroppedEntry[] = [
      ...[...node.dirs].map(([n, d]) => entry(d, `${fullPath}/${n}`)),
      ...[...node.files].map(
        ([n, content]): DroppedEntry => ({
          isDirectory: false,
          fullPath: `${fullPath}/${n}`,
          file: (ok) => ok(new File([content as BlobPart], n)),
        }),
      ),
    ];
    return {
      isDirectory: true,
      fullPath,
      // Browsers hand directory entries in batches: one at a time here, then an empty one.
      createReader: () => {
        let next = 0;
        return { readEntries: (ok) => ok(children.slice(next, ++next)) };
      },
    };
  };
  const [top] = [...root.dirs];
  if (!top) throw new Error('the folder is empty');
  return entry(top[1], `/${top[0]}`);
}

// A folder chosen in the dialog: each file knows its path inside the folder.
function chosenFolder(files: Map<string, Uint8Array>): File[] {
  return [...files].map(([path, content]) => {
    const file = new File([content as BlobPart], path.split('/').pop() ?? '');
    Object.defineProperty(file, 'webkitRelativePath', { value: path });
    return file;
  });
}

function historyOf(files: BroughtFile[]) {
  const r = readBroughtFiles(files, { codes: false });
  if (r.kind !== 'history' || !r.result.ok) throw new Error('the files could not be read');
  return r.result.value;
}

describe('AC-58 · one file field', () => {
  it('given the zip, the dropped folder or the chosen folder, when each is brought, then the same history comes out, likes included', async () => {
    const fromZip = historyOf([zipFile()]);
    const dropped = historyOf(await droppedFiles([folderEntry(unzippedFolder())]));
    const chosen = historyOf(await chosenFiles(chosenFolder(unzippedFolder())));

    expect(fromZip.watched.filter((w) => w.liked)).toHaveLength(3);
    expect(fromZip.watched.some((w) => w.title === 'Borrada')).toBe(false);
    expect(dropped).toEqual(fromZip);
    expect(chosen).toEqual(fromZip);
  });

  it('given loose CSVs of the export without likes/films.csv, when they are brought, then nothing is imported and the message names the missing file and offers the zip or the folder', async () => {
    const loose = [...fixtureFiles()]
      .filter(([path]) => !path.includes('/'))
      .map(([path, content]) => new File([content as BlobPart], path));
    expect(loose).toHaveLength(4);

    const r = readBroughtFiles(await chosenFiles(loose), { codes: false });
    expect(r).toEqual({
      kind: 'history',
      source: 'letterboxd',
      result: { ok: false, error: { kind: 'missing-files', files: ['likes/films.csv'] } },
    });
    if (r.kind !== 'history' || r.result.ok) return;
    const message = importErrorMessage(en, r.result.error);
    expect(message).toContain('likes/films.csv');
    expect(message).toContain('zip');
    expect(message).toContain('folder');
  });

  it('given only watched.csv, when it is brought, then the message names every file the history needs', () => {
    const watched = fixtureFiles().get('watched.csv') as Uint8Array;
    const r = readBroughtFiles([{ path: 'watched.csv', bytes: watched }], { codes: false });
    expect(r).toMatchObject({
      result: {
        ok: false,
        error: {
          kind: 'missing-files',
          files: ['ratings.csv', 'likes/films.csv', 'diary.csv', 'watchlist.csv'],
        },
      },
    });
  });

  it('given an IMDb ratings CSV or a code file, when each is brought to the same field, then each is recognized by its content', async () => {
    const imdb = readBroughtFiles([imdbFile()], { codes: true });
    expect(imdb).toMatchObject({ kind: 'history', source: 'imdb', result: { ok: true } });

    const code = buildCode(historyOf([zipFile()]), 'history');
    // Named as anything: it is the content that tells it is a code.
    const file = new File([`${code}\n`], 'from-a-friend');
    const opened = readBroughtFiles(await chosenFiles([file]), { codes: true });
    expect(opened).toMatchObject({
      kind: 'code',
      result: { ok: true, value: { level: 'history' } },
    });
  });

  it('given a file that is none of them, when it is brought, then the error says what the field accepts', () => {
    const notes: BroughtFile = { path: 'notes.txt', bytes: bytes('Films to watch this week') };
    for (const codes of [false, true]) {
      const r = readBroughtFiles([notes], { codes });
      expect(r).toEqual({
        kind: 'history',
        source: 'letterboxd',
        result: { ok: false, error: { kind: 'unknown-file' } },
      });
      if (r.kind !== 'history' || r.result.ok) continue;
      const message = importErrorMessage(en, r.result.error, 'letterboxd', { codes });
      expect(message).toContain('zip');
      expect(message).toContain('IMDb');
      if (codes) expect(message).toContain('code');
      else expect(message).not.toContain('code');
    }
  });

  it('given a code on your own side, when it is brought, then it is not taken as your export', () => {
    const code = buildCode(historyOf([zipFile()]), 'history');
    expect(readBroughtFiles([{ path: 'code.txt', bytes: bytes(code) }], { codes: false })).toEqual({
      kind: 'history',
      source: 'letterboxd',
      result: { ok: false, error: { kind: 'unknown-file' } },
    });
  });

  it('given two exports at once, when they are brought, then neither is read and the error says to bring one', () => {
    const r = readBroughtFiles([zipFile(), imdbFile()], { codes: false });
    expect(r).toEqual({
      kind: 'history',
      source: 'letterboxd',
      result: { ok: false, error: { kind: 'several-exports' } },
    });
    if (r.kind !== 'history' || r.result.ok) return;
    expect(importErrorMessage(en, r.result.error)).toContain('one');
  });

  it('given files that cannot be read, when the error is shown, then it carries neither their names nor their content', () => {
    const secrets = ['SECRETUSER', 'SECRET-TITLE'];
    const cases = [
      [{ path: `letterboxd-${secrets[0]}.zip`, bytes: bytes(`${secrets[1]},x\r\n`) }],
      [
        {
          path: `${secrets[0]}.csv`,
          bytes: bytes(`Date,Name,Year,Letterboxd URI\r\n,${secrets[1]},,\r\n`),
        },
      ],
    ];
    for (const files of cases) {
      for (const codes of [false, true]) {
        const r = readBroughtFiles(files, { codes });
        expect(r.kind).toBe('history');
        if (r.kind !== 'history' || r.result.ok) throw new Error('it should not be read');
        const shown =
          JSON.stringify(r.result.error) +
          importErrorMessage(en, r.result.error, r.source, { codes });
        for (const s of secrets) expect(shown).not.toContain(s);
      }
    }
  });
});
