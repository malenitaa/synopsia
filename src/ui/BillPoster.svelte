<script lang="ts">
  // The poster of a film on the bill, with the prediction stuck on its corner when there is one.
  // A film with no poster, or one TMDB cannot give, has its title on a plain card instead.
  import type { Recommendation } from '#domain/recommendations.ts';
  import { type FilmOnTheBill, titleIn } from '#domain/showtimes.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { posterOf } from '../composition.ts';

  let { film, stars }: { film: FilmOnTheBill; stars: Recommendation['stars'] } = $props();

  const i18n = useI18n();
  let failed = $state(false);
  const id = $derived(film.catalog?.tmdbId && !failed ? film.catalog.id : null);
</script>

<div class="poster" class:titled={!id}>
  {#if id}
    <img src={posterOf(id)} alt="" width="342" height="513" loading="lazy" onerror={() => (failed = true)} />
  {:else}
    <span class="name" translate="no" aria-hidden="true">{titleIn(film, i18n.locale)}</span>
  {/if}
  {#if stars}
    <span class="prediction">
      <span class="unseen"
        >{i18n.t.recommendations.predicted(stars.estimate, stars.interval.low, stars.interval.high)}</span
      >
      <span class="estimate" aria-hidden="true">{i18n.t.showtimes.estimate(stars.estimate)}</span>
      <span aria-hidden="true">{i18n.t.showtimes.range(stars.interval.low, stars.interval.high)}</span>
    </span>
  {/if}
</div>

<style>
  .poster {
    position: relative;
    aspect-ratio: 2 / 3;
    border: 6px solid #fff;
    border-radius: 8px;
    background: var(--shadow);
    box-shadow: 7px 8px 0 var(--shadow);
    rotate: var(--tilt, -1.5deg);
    container-type: inline-size;
  }
  .poster img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .poster.titled {
    display: flex;
    align-items: flex-end;
    padding: 6%;
    background: var(--card, var(--accent));
    color: var(--ink);
    overflow-wrap: anywhere;
  }
  .name {
    max-height: 100%;
    overflow: hidden;
    font: 400 clamp(11px, 12cqi, 26px) / 1.1 var(--display);
  }

  .prediction {
    position: absolute;
    top: -18px;
    right: -12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 7px 11px 6px;
    border-radius: 10px;
    background: var(--highlight);
    color: var(--ink);
    box-shadow: 3px 3px 0 var(--shadow);
    font: 400 12px / 1 var(--text);
    rotate: 4deg;
  }
  .estimate {
    font: 400 24px / 1 var(--display);
  }
  .unseen {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
