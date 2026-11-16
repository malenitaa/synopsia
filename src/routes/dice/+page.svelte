<script lang="ts">
  // Minimal dice page. The design comes with the visual direction.
  import type { DiceError } from '#domain/dice.ts';
  import type { Film, Result } from '#domain/history.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { diceErrorMessage } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';
  import { rollTheDice } from '../../composition.ts';

  const i18n = useI18n();
  let roll = $state<Result<Film, DiceError> | null>(null);

  function rollNow() {
    if (session.history) roll = rollTheDice(session.history.watchlist);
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
    <p data-testid="film" translate="no">
      {roll.value.title}{roll.value.year === null ? '' : ` (${roll.value.year})`}
    </p>
  {:else if roll}
    <p role="alert">{diceErrorMessage(i18n.t, roll.error)}</p>
  {/if}
{/if}
