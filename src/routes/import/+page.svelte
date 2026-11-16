<script lang="ts">
  // Minimal page to bring the export. The design comes with the visual direction.
  import type { History, ImportError, Result } from '#domain/history.ts';
  import ExportPicker from '#ui/ExportPicker.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { importErrorMessage } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';

  const i18n = useI18n();
  let result = $state<Result<History, ImportError> | null>(null);

  function onRead(r: Result<History, ImportError>) {
    result = r;
    if (r.ok) session.history = r.value;
  }
</script>

<svelte:head>
  <title>{i18n.t.import.pageTitle}</title>
</svelte:head>

<h1>{i18n.t.import.heading}</h1>
<p>{i18n.t.import.intro}</p>

<ExportPicker {onRead} />

{#if result?.ok}
  {@const h = result.value}
  <dl data-testid="summary">
    <dt>{i18n.t.import.watched}</dt>
    <dd>{h.watched.length}</dd>
    <dt>{i18n.t.import.rated}</dt>
    <dd>{h.watched.filter((w) => w.rating !== null).length}</dd>
    <dt>{i18n.t.import.liked}</dt>
    <dd>{h.watched.filter((w) => w.liked).length}</dd>
    <dt>{i18n.t.import.rewatches}</dt>
    <dd>{h.watched.reduce((total, w) => total + w.rewatches, 0)}</dd>
    <dt>{i18n.t.import.inWatchlist}</dt>
    <dd>{h.watchlist.length}</dd>
  </dl>
{:else if result}
  <p role="alert">{importErrorMessage(i18n.t, result.error)}</p>
{/if}
