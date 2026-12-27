<script lang="ts">
  // The dice: a random film from the watchlist, shown as a card with its poster and its
  // directors when the film was found in the catalog, and with its title and year when not.
  import type { FilmCard } from '#adapters/film-api/protocol.ts';
  import type { DiceError } from '#domain/dice.ts';
  import { catalogFilmOf } from '#domain/film-recognition.ts';
  import type { Film, Result } from '#domain/history.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { diceErrorMessage } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';
  import FilmTicket from '#ui/FilmTicket.svelte';
  import { filmCard, rollTheDice } from '../../composition.ts';

  const i18n = useI18n();
  let roll = $state<Result<Film, DiceError> | null>(null);
  let card = $state<FilmCard | null>(null);
  let poster = $state(false);
  // Each roll asks for its own card, and an answer for an earlier roll is dropped, also when
  // the film that came out has no card to ask for.
  let rolls = 0;

  async function rollNow() {
    if (!session.history) return;
    const mine = ++rolls;
    roll = rollTheDice(session.history.watchlist);
    card = null;
    poster = false;
    const recognition = session.recognition?.status === 'done' ? session.recognition.films : null;
    const found = roll.ok ? catalogFilmOf(recognition, roll.value) : undefined;
    if (!found) return;
    const answer = await filmCard(found.id);
    if (mine === rolls && answer.ok) {
      card = answer.value;
      poster = found.tmdbId !== null;
    }
  }
</script>

<Seo title={i18n.t.dice.pageTitle} description={i18n.t.dice.metaDescription} />

<h1>{i18n.t.dice.heading}</h1>

{#if !session.history}
  <p>{i18n.t.dice.needExport}</p>
  <a href={i18n.href('/import')}>{i18n.t.nav.import}</a>
{:else if session.history.watchlist.length === 0}
  <p role="alert">{diceErrorMessage(i18n.t, { kind: 'empty-watchlist' })}</p>
{:else}
  <p>{i18n.t.dice.intro(session.history.watchlist.length)}</p>
  <button type="button" onclick={rollNow}>{roll ? i18n.t.dice.rollAgain : i18n.t.dice.roll}</button>
  {#if roll?.ok}
    <FilmTicket
      film={roll.value}
      label={i18n.t.dice.tonight}
      {card}
      hasPoster={poster}
      testid="film"
    />
  {:else if roll}
    <p role="alert">{diceErrorMessage(i18n.t, roll.error)}</p>
  {/if}
{/if}
