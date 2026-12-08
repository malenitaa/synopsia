// Turns what the browser hands over, chosen in the dialog or dropped on the field, into files
// with their path inside a folder, so a folder is read like the zip it came from.
import { type BroughtFile, isExportFile } from '../composition.ts';

/** The part of a dropped entry (`webkitGetAsEntry`) that is used: a file or a folder. */
export type DroppedEntry =
  | {
      isDirectory: false;
      fullPath: string;
      file: (ok: (file: File) => void, fail?: (error: unknown) => void) => void;
    }
  | {
      isDirectory: true;
      fullPath: string;
      createReader: () => {
        readEntries: (
          ok: (entries: DroppedEntry[]) => void,
          fail?: (error: unknown) => void,
        ) => void;
      };
    };

// An export is a few megabytes. A file past this is not read, so a video or an installer
// brought by mistake is not loaded into the tab.
const MAX_FILE_BYTES = 50 * 1024 * 1024;

// A file brought alone is read to tell what it is. Inside a folder only the files the history is
// read from are: the folder may be Downloads, with anything next to the export. A file that is
// not read keeps its path with no content, so a folder without the export still says it is not one.
const wanted = (path: string) => !path.includes('/') || isExportFile(path);
const unread = (path: string): BroughtFile => ({ path, bytes: new Uint8Array() });

const read = async (path: string, file: Blob): Promise<BroughtFile> =>
  file.size > MAX_FILE_BYTES
    ? unread(path)
    : { path, bytes: new Uint8Array(await file.arrayBuffer()) };

/** Files from the dialog. A chosen folder gives each file its path inside it. */
export function chosenFiles(files: Iterable<File>): Promise<BroughtFile[]> {
  return Promise.all(
    [...files].map((f) => {
      const path = f.webkitRelativePath || f.name;
      return wanted(path) ? read(path, f) : unread(path);
    }),
  );
}

/** Files and folders dropped on the field, each file with its path from what was dropped. */
export async function droppedFiles(entries: readonly DroppedEntry[]): Promise<BroughtFile[]> {
  const found: BroughtFile[] = [];
  const walk = async (entry: DroppedEntry): Promise<void> => {
    if (!entry.isDirectory) {
      const path = entry.fullPath.replace(/^\//, '');
      if (!wanted(path)) {
        found.push(unread(path));
        return;
      }
      const file = await new Promise<File>((ok, fail) => entry.file(ok, fail));
      found.push(await read(path, file));
      return;
    }
    // A folder is read in batches until one comes empty.
    const reader = entry.createReader();
    for (;;) {
      const batch = await new Promise<DroppedEntry[]>((ok, fail) => reader.readEntries(ok, fail));
      if (batch.length === 0) return;
      for (const child of batch) await walk(child);
    }
  };
  for (const entry of entries) await walk(entry);
  return found;
}
