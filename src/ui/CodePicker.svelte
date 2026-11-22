<script lang="ts">
  // Receives another person's profile code: pasted or as a file. Where the file comes through
  // the export field instead, only the box to paste it is shown.
  import type { Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import { openProfileCode } from '../composition.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let {
    onOpen,
    file = true,
  }: { onOpen: (result: Result<SharedProfile, CodeError>) => void; file?: boolean } = $props();

  const i18n = useI18n();
  let pasted = $state('');

  // After a code opens, the box is emptied so the next one can be pasted.
  function openPasted() {
    const result = openProfileCode(pasted);
    if (result.ok) pasted = '';
    onOpen(result);
  }

  async function fromFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    onOpen(openProfileCode(await file.text()));
    // Lets the same file be chosen again.
    input.value = '';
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
  onclick={openPasted}
>
  {i18n.t.code.open}
</button>

{#if file}
  <label>
    {i18n.t.code.fileLabel}
    <input type="file" accept=".txt,text/plain" onchange={fromFile} />
  </label>
{/if}
