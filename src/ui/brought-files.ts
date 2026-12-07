// Turns what the browser hands over, chosen in the dialog or dropped on the field, into files
// with their path inside a folder, so a folder is read like the zip it came from.
import type { BroughtFile } from '../composition.ts';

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

const read = async (path: string, file: Blob): Promise<BroughtFile> => ({
  path,
  bytes: new Uint8Array(await file.arrayBuffer()),
});

/** Files from the dialog. A chosen folder gives each file its path inside it. */
export function chosenFiles(files: Iterable<File>): Promise<BroughtFile[]> {
  return Promise.all([...files].map((f) => read(f.webkitRelativePath || f.name, f)));
}

/** Files and folders dropped on the field, each file with its path from what was dropped. */
export async function droppedFiles(entries: readonly DroppedEntry[]): Promise<BroughtFile[]> {
  const found: BroughtFile[] = [];
  const walk = async (entry: DroppedEntry): Promise<void> => {
    if (!entry.isDirectory) {
      const file = await new Promise<File>((ok, fail) => entry.file(ok, fail));
      found.push(await read(entry.fullPath.replace(/^\//, ''), file));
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
