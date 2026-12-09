<script lang="ts">
  // Similar films: a wall of posters, each with how many agreed on a badge. Why a film is
  // there opens below its poster, so the page shows pictures first and words on demand.
  import type { NamedShared, SimilarBody } from '#adapters/similar-api/protocol.ts';
  import type { CatalogFilm } from '#domain/catalog.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { findFilms, popularFilms, posterOf, similarTo } from '../../composition.ts';

  const i18n = useI18n();
  let films = $state<{ status: 'working' } | { status: 'done'; films: CatalogFilm[] } | { status: 'unavailable' }>({
    status: 'working',
  });
  let text = $state('');
  let similar = $state<
    { status: 'working' } | { status: 'done'; body: SimilarBody } | { status: 'unavailable' } | null
  >(null);
  let asked = 0;

  $effect(() => {
    popularFilms().then((r) => {
      films = r.ok ? { status: 'done', films: r.value } : { status: 'unavailable' };
    });
  });

  const found = $derived(films.status === 'done' ? findFilms(films.films, text) : []);

  function pick(film: CatalogFilm) {
    const ask = ++asked;
    similar = { status: 'working' };
    similarTo(film.id).then((r) => {
      // Another film may have been picked meanwhile: the last one wins.
      if (ask !== asked) return;
      similar = r.ok ? { status: 'done', body: r.value } : { status: 'unavailable' };
    });
  }

  /** At most this many tags fit on one line under a poster. */
  const TAGS = 3;

  /** What two films share, as short tags, the ones that have a name. */
  function tags(shared: NamedShared[]): { text: string; sentence: string }[] {
    return shared
      .filter((s): s is NamedShared & { label: string } => s.label !== null)
      .slice(0, TAGS)
      .map((s) => ({ text: i18n.t.similar.tag(s.kind, s.label), sentence: i18n.t.similar.shared(s.kind, s.label) }));
  }

  // Posters that could not be loaded: their frame stays, empty, so every tile keeps its size.
  let missing = $state<string[]>([]);
  const hasPoster = (f: CatalogFilm) => f.tmdbId !== null && !missing.includes(f.id);

  const name = (f: CatalogFilm) => (f.year === null ? f.title : `${f.title} (${f.year})`);

  // Dónde ver says on which streaming platforms a film is, and opens it from its TMDB id. The
  // link carries only that id, which is public, and the site sends no referrer.
  const whereToWatch = (tmdbId: string) => `https://catalogio.vercel.app/?tmdb=${encodeURIComponent(tmdbId)}`;
</script>

{#snippet watch(film: CatalogFilm)}
  {#if film.tmdbId !== null}
    <a
      class="similar-watch"
      href={whereToWatch(film.tmdbId)}
      target="_blank"
      rel="noopener"
      aria-label={i18n.t.similar.whereToWatchLabel(name(film))}>{i18n.t.similar.whereToWatch}</a
    >
  {/if}
{/snippet}

{#snippet poster(film: CatalogFilm, kind: string)}
  <span class={kind} aria-hidden="true">
    {#if hasPoster(film)}
      <img
        class="similar-img"
        src={posterOf(film.id)}
        alt=""
        width="342"
        height="513"
        loading="lazy"
        onerror={() => (missing = [...missing, film.id])}
      />
    {/if}
  </span>
{/snippet}

<Seo title={i18n.t.similar.pageTitle} description={i18n.t.similar.metaDescription} />

<h1>{i18n.t.similar.heading}</h1>

{#if films.status === 'unavailable'}
  <p role="status">{i18n.t.similar.unavailable}</p>
{:else if films.status === 'working'}
  <p role="status">{i18n.t.similar.loading}</p>
{:else}
  <p>{i18n.t.similar.intro(films.films.length)}</p>
  <label>
    {i18n.t.similar.search}
    <input type="search" bind:value={text} autocomplete="off" />
  </label>
  {#if text.trim() !== '' && found.length === 0}
    <p>{i18n.t.similar.noMatch}</p>
  {:else}
    <ul data-testid="search-results">
      {#each found as film (film.id)}
        <li><button type="button" onclick={() => pick(film)} translate="no">{name(film)}</button></li>
      {/each}
    </ul>
  {/if}
{/if}

{#if similar?.status === 'done'}
  <section class="wide similar" data-testid="similar">
    <div class="similar-head">
      {@render poster(similar.body.film, 'similar-poster picked')}
      <div>
        <h2>{i18n.t.similar.similarTo} <span translate="no">{name(similar.body.film)}</span></h2>
        {#if similar.body.similar.length > 0}<p>{i18n.t.similar.openForWhy}</p>{/if}
        {@render watch(similar.body.film)}
      </div>
    </div>
    {#if similar.body.similar.length === 0}
      <p>{i18n.t.similar.none}</p>
    {:else}
      <ol class="similar-wall">
        {#each similar.body.similar as s, i (s.film.id)}
          <li class="similar-tile" style:--tilt="{[-2, 1.5, -1, 2][i % 4]}deg">
            <details class="similar-details" open={i === 0}>
              <summary>
                <span class="similar-frame">
                  {@render poster(s.film, 'similar-poster')}
                  <span class="similar-badge">{i18n.t.similar.agreement(s.agreed)}</span>
                </span>
                <span class="similar-name">
                  <strong class="similar-title" translate="no" title={name(s.film)}>{name(s.film)}</strong>
                  <svg class="similar-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                </span>
              </summary>
              <div class="similar-why">
                <ul class="similar-tags">
                  {#each tags(s.shared) as t (t.text)}
                    <li class="similar-tag" translate="no" title={t.sentence}>{t.text}</li>
                  {/each}
                </ul>
                <p><strong>{i18n.t.similar.ratedBoth(s.raters)}</strong><br />{i18n.t.similar.agreed(s.agreed)}</p>
              </div>
            </details>
            {@render watch(s.film)}
          </li>
        {/each}
      </ol>
    {/if}
  </section>
{:else if similar?.status === 'unavailable'}
  <p role="status">{i18n.t.similar.unavailable}</p>
{:else if similar?.status === 'working'}
  <p role="status">{i18n.t.similar.loading}</p>
{/if}
