<script lang="ts">
  // Receives another person's profile code: pasted or as a file.
  import type { Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import { openProfileCode } from '../composition.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let { onOpen }: { onOpen: (result: Result<SharedProfile, CodeError>) => void } = $props();

  const i18n = useI18n();
  let pasted = $state('');

  async function fromFile(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    if (file) onOpen(openProfileCode(await file.text()));
  }
</script>

<label>
  {i18n.t.code.pasteLabel}
  <textarea bind:value={pasted} rows="3" autocomplete="off" spellcheck="false" translate="no"
  ></textarea>
</label>
<button
  type="button"
  disabled={pasted.trim() === ''}
  onclick={() => onOpen(openProfileCode(pasted))}
>
  {i18n.t.code.open}
</button>

<label>
  {i18n.t.code.fileLabel}
  <input type="file" accept=".txt,text/plain" onchange={fromFile} />
</label>
