<script lang="ts">
  // One film as a ticket of its own: its poster on the left when there is one, then a label,
  // its title and year, who directed it and what it is about. The title and year come from the
  // person's list; the rest, from the catalog card when the film was found there.
  import type { FilmCard } from '#adapters/film-api/protocol.ts';
  import type { Film } from '#domain/history.ts';
  import { posterOf } from '../composition.ts';
  import { useI18n } from './i18n/i18n.svelte.ts';

  let {
    film,
    label,
    card,
    hasPoster,
    note = null,
    testid = undefined,
  }: {
    film: Film;
    label: string;
    card: FilmCard | null;
    hasPoster: boolean;
    note?: string | null;
    testid?: string;
  } = $props();

  const i18n = useI18n();
  // The film whose poster failed: the next one shown here still gets to load its own.
  let failed = $state<string | null>(null);
</script>

<article class="film-card" data-testid={testid}>
  {#if card && hasPoster && failed !== card.id}
    <img
      src={posterOf(card.id)}
      alt={i18n.t.dice.posterAlt(film.title)}
      width="342"
      height="513"
      onerror={() => (failed = card.id)}
    />
  {/if}
  <div class="about">
    <p class="label">{label}</p>
    <h2 translate="no">{film.title}</h2>
    {#if film.year !== null}<p class="year">{film.year}</p>{/if}
    {#if card && card.directors.length > 0}
      <p class="directors">{i18n.t.dice.directedBy(card.directors.join(', '))}</p>
    {/if}
    {#if card?.synopsis}<p class="synopsis">{card.synopsis}</p>{/if}
    {#if note}<p class="note">{note}</p>{/if}
  </div>
</article>
