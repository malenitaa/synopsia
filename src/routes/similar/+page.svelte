<script lang="ts">
  // Minimal similar films page. The design comes with the visual direction.
  import type { NamedShared, SimilarBody } from '#adapters/similar-api/protocol.ts';
  import type { CatalogFilm } from '#domain/catalog.ts';
  import type { Kind } from '#domain/taste-profile.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { findFilms, popularFilms, similarTo } from '../../composition.ts';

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

  /** What two films share, one line per kind, with the names that are known. */
  function reasons(shared: NamedShared[]): [Kind, string[]][] {
    const byKind = new Map<Kind, string[]>();
    for (const s of shared) {
      if (s.label === null) continue;
      byKind.set(s.kind, [...(byKind.get(s.kind) ?? []), s.label]);
    }
    return [...byKind];
  }

  const name = (f: CatalogFilm) => (f.year === null ? f.title : `${f.title} (${f.year})`);
</script>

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
  <section data-testid="similar">
    <h2>{i18n.t.similar.similarTo} <span translate="no">{name(similar.body.film)}</span></h2>
    {#if similar.body.similar.length === 0}
      <p>{i18n.t.similar.none}</p>
    {:else}
      <ol>
        {#each similar.body.similar as s (s.film.id)}
          <li>
            <strong translate="no">{name(s.film)}</strong>
            <ul>
              {#each reasons(s.shared) as [kind, names] (kind)}
                <li translate="no">{i18n.t.similar.shared(kind, ...names)}</li>
              {/each}
              <li>{i18n.t.similar.ratedBoth(s.raters, s.agreed)}</li>
            </ul>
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
