<script lang="ts">
  // Minimal recommendations page. The design comes with the visual direction.
  import type { Recommendation } from '#domain/recommendations.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { session } from '#ui/session.svelte.ts';
  import { recommendationsFor } from '../../composition.ts';

  const i18n = useI18n();
  let shown = $state<
    | { status: 'working' }
    | { status: 'done'; films: Recommendation[]; outOf: number }
    | { status: 'unavailable' }
    | null
  >(null);
  let asked = 0;
  $effect(() => {
    const history = session.history;
    if (!history) {
      shown = null;
      return;
    }
    const ask = ++asked;
    shown = { status: 'working' };
    recommendationsFor(history).then((r) => {
      // Another export may have been brought in while this one was being worked out.
      if (ask !== asked) return;
      shown = r.ok ? { status: 'done', ...r.value } : { status: 'unavailable' };
    });
  });
</script>

<Seo title={i18n.t.recommendations.pageTitle} description={i18n.t.recommendations.metaDescription} />

<h1>{i18n.t.recommendations.heading}</h1>

{#if !session.history}
  <p>{i18n.t.recommendations.needExport}</p>
  <a href={i18n.href('/import')}>{i18n.t.nav.import}</a>
{:else if shown?.status === 'done'}
  <p>{i18n.t.recommendations.intro(shown.outOf)}</p>
  {#if shown.films.some((r) => r.stars === null)}
    <p>{i18n.t.recommendations.noRatings}</p>
  {:else}
    <p>{i18n.t.recommendations.range}</p>
  {/if}
  <ol data-testid="recommendations">
    {#each shown.films as r (r.film.id)}
      <li>
        <span translate="no">{r.film.title}{r.film.year === null ? '' : ` (${r.film.year})`}</span>
        {#if r.stars}
          <span>
            {i18n.t.recommendations.predicted(r.stars.estimate, r.stars.interval.low, r.stars.interval.high)}
          </span>
        {/if}
      </li>
    {/each}
  </ol>
{:else if shown?.status === 'unavailable'}
  <p role="status">{i18n.t.recommendations.unavailable}</p>
{:else}
  <p role="status">{i18n.t.recommendations.loading}</p>
{/if}
