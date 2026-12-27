<script lang="ts">
  // Minimal page to bring the export. The design comes with the visual direction.
  import type { Film, History, ImportError, Result } from '#domain/history.ts';
  import ExportPicker from '#ui/ExportPicker.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { importErrorMessage } from '#ui/messages.ts';
  import { bringMyHistory, session } from '#ui/session.svelte.ts';

  const i18n = useI18n();
  let result = $state<Result<History, ImportError> | null>(null);

  let source = $state<History['source']>('letterboxd');

  function onRead(r: Result<History, ImportError>, from: History['source']) {
    source = from;
    result = r;
    if (r.ok) bringMyHistory(r.value);
  }

  const name = (f: Film) => (f.year === null ? f.title : `${f.title} (${f.year})`);
</script>

<Seo title={i18n.t.import.pageTitle} description={i18n.t.import.metaDescription} />

<h1>{i18n.t.import.heading}</h1>
<p>{i18n.t.import.intro}</p>
<!-- A new tab, so the person comes back here with the zip already downloaded. -->
<p>
  <a href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener">
    {i18n.t.import.exportLink}
  </a>
</p>

<ExportPicker {onRead} />

{#if result?.ok}
  {@const h = result.value}
  <dl data-testid="summary">
    <dt>{i18n.t.import.watched}</dt>
    <dd>{i18n.t.numbers.count(h.watched.length)}</dd>
    <dt>{i18n.t.import.rated}</dt>
    <dd>{i18n.t.numbers.count(h.watched.filter((w) => w.rating !== null).length)}</dd>
    <dt>{i18n.t.import.liked}</dt>
    <dd>{i18n.t.numbers.count(h.watched.filter((w) => w.liked).length)}</dd>
    <dt>{i18n.t.import.rewatches}</dt>
    <dd>{i18n.t.numbers.count(h.watched.reduce((total, w) => total + w.rewatches, 0))}</dd>
    <dt>{i18n.t.import.inWatchlist}</dt>
    <dd>{i18n.t.numbers.count(h.watchlist.length)}</dd>
  </dl>

  {@const recognition = session.recognition}
  {#if recognition?.status === 'looking'}
    <p data-testid="recognition">{i18n.t.recognition.looking}</p>
  {:else if recognition?.status === 'unavailable'}
    <p data-testid="recognition" role="status">{i18n.t.recognition.unavailable}</p>
  {:else if recognition?.status === 'done'}
    {@const films = recognition.films}
    {@const total = films.recognized.length + films.ambiguous.length + films.unrecognized.length}
    <section data-testid="recognition">
      <p>{i18n.t.recognition.summary(films.recognized.length, total)}</p>
      {#if films.ambiguous.length > 0}
        <p>{i18n.t.recognition.ambiguous(films.ambiguous.length)}</p>
      {/if}
      {#if films.unrecognized.length > 0}
        <details>
          <summary>{i18n.t.recognition.unrecognized(films.unrecognized.length)}</summary>
          <p>{i18n.t.recognition.unrecognizedNote}</p>
          <ul>
            {#each films.unrecognized as film (name(film))}
              <li translate="no">{name(film)}</li>
            {/each}
          </ul>
        </details>
      {/if}
    </section>
  {/if}
{:else if result}
  <p role="alert">{importErrorMessage(i18n.t, result.error, source)}</p>
{/if}
