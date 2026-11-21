<script lang="ts">
  // The dice: a random film from the watchlist, shown as a card with its poster and its
  // directors when the film was found in the catalog, and with its title and year when not.
  import type { FilmCard } from '#adapters/film-api/protocol.ts';
  import type { DiceError } from '#domain/dice.ts';
  import { catalogFilmOf } from '#domain/film-recognition.ts';
  import type { Film, Result } from '#domain/history.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { diceErrorMessage } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';
  import { filmCard, posterOf, rollTheDice } from '../../composition.ts';

  const i18n = useI18n();
  let roll = $state<Result<Film, DiceError> | null>(null);
  let card = $state<FilmCard | null>(null);
  let poster = $state(false);
  // Each roll asks for its own card; an answer for an earlier roll is dropped.
  let rolls = 0;

  async function rollNow() {
    if (!session.history) return;
    roll = rollTheDice(session.history.watchlist);
    card = null;
    poster = false;
    const recognition = session.recognition?.status === 'done' ? session.recognition.films : null;
    const found = roll.ok ? catalogFilmOf(recognition, roll.value) : undefined;
    if (!found) return;
    const mine = ++rolls;
    const answer = await filmCard(found.id);
    if (mine === rolls && answer.ok) {
      card = answer.value;
      poster = found.tmdbId !== null;
    }
  }
</script>

<svelte:head>
  <title>{i18n.t.dice.pageTitle}</title>
</svelte:head>

<h1>{i18n.t.dice.heading}</h1>

{#if !session.history}
  <p>{i18n.t.dice.needExport}</p>
  <a href="/import">{i18n.t.nav.import}</a>
{:else if session.history.watchlist.length === 0}
  <p role="alert">{diceErrorMessage(i18n.t, { kind: 'empty-watchlist' })}</p>
{:else}
  <p>{i18n.t.dice.intro(session.history.watchlist.length)}</p>
  <button type="button" onclick={rollNow}>{roll ? i18n.t.dice.rollAgain : i18n.t.dice.roll}</button>
  {#if roll?.ok}
    <article class="film-card" data-testid="film">
      {#if card && poster}
        <img
          src={posterOf(card.id)}
          alt={i18n.t.dice.posterAlt(roll.value.title)}
          width="342"
          height="513"
          onerror={() => (poster = false)}
        />
      {/if}
      <div class="about">
        <p class="label">{i18n.t.dice.tonight}</p>
        <h2 translate="no">{roll.value.title}</h2>
        {#if roll.value.year !== null}<p class="year">{roll.value.year}</p>{/if}
        {#if card && card.directors.length > 0}
          <p class="directors">{i18n.t.dice.directedBy(card.directors.join(', '))}</p>
        {/if}
      </div>
    </article>
    {#if card && poster}<p class="credit">{i18n.t.dice.tmdb}</p>{/if}
  {:else if roll}
    <p role="alert">{diceErrorMessage(i18n.t, roll.error)}</p>
  {/if}
{/if}
