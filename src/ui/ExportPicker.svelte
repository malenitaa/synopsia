<script lang="ts">
  // The ways to bring an export: the Letterboxd zip, the folder Safari leaves after unzipping
  // it, or the ratings CSV of IMDb.
  import type { History, ImportError, Result } from '#domain/history.ts';
  import { importImdbRatings, importLetterboxdFolder, importLetterboxdZip } from '../composition.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let {
    onRead,
  }: {
    onRead: (result: Result<History, ImportError>, source: History['source']) => void;
  } = $props();

  const i18n = useI18n();

  async function fromZip(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    onRead(importLetterboxdZip(new Uint8Array(await file.arrayBuffer())), 'letterboxd');
  }

  async function fromFolder(e: Event) {
    const list = (e.currentTarget as HTMLInputElement).files;
    if (!list) return;
    const files = new Map<string, Uint8Array>();
    for (const f of list) {
      files.set(f.webkitRelativePath || f.name, new Uint8Array(await f.arrayBuffer()));
    }
    onRead(importLetterboxdFolder(files), 'letterboxd');
  }

  async function fromImdb(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!file) return;
    onRead(importImdbRatings(new Uint8Array(await file.arrayBuffer())), 'imdb');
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

<label>
  {i18n.t.import.imdbLabel}
  <input type="file" accept=".csv,text/csv" onchange={fromImdb} />
</label>
