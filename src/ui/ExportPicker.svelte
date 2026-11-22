<script lang="ts">
  // One field for the export, whatever it is: the Letterboxd zip, its unzipped folder, the
  // ratings CSV of IMDb and, on the other person's side, the file of a profile code. Each file
  // is told apart by its content. A folder can be dropped or chosen with the link below.
  import type { History, ImportError, Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import { type BroughtFile, readBroughtFiles } from '../composition.ts';
  import { chosenFiles, type DroppedEntry, droppedFiles } from './brought-files.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let {
    onRead,
    onOpen,
  }: {
    onRead: (result: Result<History, ImportError>, source: History['source']) => void;
    /** Given only where a code is taken: then the field also opens a code file. */
    onOpen?: (result: Result<SharedProfile, CodeError>) => void;
  } = $props();

  const i18n = useI18n();
  let over = $state(false);

  function bring(files: BroughtFile[]) {
    if (files.length === 0) return;
    const r = readBroughtFiles(files, { codes: onOpen !== undefined });
    if (r.kind === 'code') onOpen?.(r.result);
    else onRead(r.result, r.source);
  }

  async function fromDialog(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    if (!input.files) return;
    bring(await chosenFiles(input.files));
    // Lets the same file be chosen again.
    input.value = '';
  }

  function fromDrop(e: DragEvent) {
    e.preventDefault();
    over = false;
    const transfer = e.dataTransfer;
    if (!transfer) return;
    // The entries have to be taken while the drop event lasts.
    const entries = [...transfer.items]
      .map((item) => item.webkitGetAsEntry?.() as DroppedEntry | null | undefined)
      .filter((entry) => entry !== null && entry !== undefined);
    const read = entries.length > 0 ? droppedFiles(entries) : chosenFiles(transfer.files);
    read.then(bring);
  }

  function dragOver(e: DragEvent) {
    e.preventDefault();
    over = true;
  }
</script>

<div
  class="export-drop"
  class:over
  role="group"
  ondragover={dragOver}
  ondragleave={() => (over = false)}
  ondrop={fromDrop}
>
  <label>
    {onOpen ? i18n.t.import.fileOrCodeLabel : i18n.t.import.fileLabel}
    <input type="file" accept=".zip,.csv,.txt" multiple onchange={fromDialog} />
  </label>
  <p class="hint">{i18n.t.import.dropHint}</p>
  <label class="folder-link">
    {i18n.t.import.folderLink}
    <input type="file" webkitdirectory multiple onchange={fromDialog} />
  </label>
</div>

