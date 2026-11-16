<script lang="ts">
  // The two ways to bring an export: the zip, or the folder Safari leaves after unzipping it.
  import type { History, ImportError, Result } from '#domain/history.ts';
  import { importLetterboxdFolder, importLetterboxdZip } from '../composition.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let { onRead }: { onRead: (result: Result<History, ImportError>) => void } = $props();

  const i18n = useI18n();

  async function fromZip(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    onRead(importLetterboxdZip(new Uint8Array(await file.arrayBuffer())));
  }

  async function fromFolder(e: Event) {
    const list = (e.currentTarget as HTMLInputElement).files;
    if (!list) return;
    const files = new Map<string, Uint8Array>();
    for (const f of list) {
      files.set(f.webkitRelativePath || f.name, new Uint8Array(await f.arrayBuffer()));
    }
    onRead(importLetterboxdFolder(files));
  }
</script>

<label>
  {i18n.t.import.zipLabel}
  <input type="file" accept=".zip,application/zip" onchange={fromZip} />
</label>

<label>
  {i18n.t.import.folderLabel}
  <input type="file" webkitdirectory multiple onchange={fromFolder} />
</label>
