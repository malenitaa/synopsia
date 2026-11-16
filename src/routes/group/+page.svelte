<script lang="ts">
  // Minimal page for the group pick. The design comes with the visual direction.
  import { MAX_PEOPLE } from '#domain/group-watchlist.ts';
  import type { Film, Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import CodePicker from '#ui/CodePicker.svelte';
  import type { Messages } from '#ui/i18n/en.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import { codeErrorMessage, groupErrorMessage } from '#ui/messages.ts';
  import { session } from '#ui/session.svelte.ts';
  import { pickForTheGroup } from '../../composition.ts';

  const i18n = useI18n();
  // The watchlist of each person added with a code. Yours comes from the session.
  let others = $state<Film[][]>([]);
  let notice = $state<((t: Messages) => string) | null>(null);

  const watchlists = $derived(
    session.history ? [session.history.watchlist, ...others] : others,
  );
  const picks = $derived(pickForTheGroup(watchlists));

  function onOpen(r: Result<SharedProfile, CodeError>) {
    notice = r.ok ? null : (t) => codeErrorMessage(t, r.error);
    if (r.ok) others.push(r.value.history.watchlist);
  }

  const name = (f: Film) => (f.year === null ? f.title : `${f.title} (${f.year})`);
  // People are numbered as they are seen: you are the first when your export is in.
  const numberOf = (i: number) => i + (session.history ? 2 : 1);
</script>

<svelte:head>
  <title>{i18n.t.group.pageTitle}</title>
</svelte:head>

<h1>{i18n.t.group.heading}</h1>
<p>{i18n.t.group.intro}</p>

<section>
  <h2>{i18n.t.group.people}</h2>
  <ul data-testid="people">
    {#if session.history}
      <li>{i18n.t.group.you(session.history.watchlist.length)}</li>
    {/if}
    {#each others as watchlist, i (i)}
      <li>
        {i18n.t.group.person(numberOf(i), watchlist.length)}
        <button type="button" onclick={() => others.splice(i, 1)}>{i18n.t.group.remove}</button>
      </li>
    {/each}
  </ul>
  {#if !session.history}
    <p>{i18n.t.group.bringYours} <a href="/import">{i18n.t.nav.import}</a></p>
  {/if}
</section>

<section>
  <h2>{i18n.t.group.addPerson}</h2>
  {#if watchlists.length >= MAX_PEOPLE}
    <p>{i18n.t.group.full(MAX_PEOPLE)}</p>
  {:else}
    <CodePicker {onOpen} />
  {/if}
</section>

{#if notice}
  <p role="alert">{notice(i18n.t)}</p>
{/if}

<section data-testid="picks">
  <h2>{i18n.t.group.results}</h2>
  {#if !picks.ok}
    <p>{groupErrorMessage(i18n.t, picks.error)}</p>
  {:else if picks.value.length === 0}
    <p>{i18n.t.group.nothingShared}</p>
  {:else}
    <table>
      <thead>
        <tr><th>{i18n.t.group.film}</th><th>{i18n.t.group.wantedBy}</th></tr>
      </thead>
      <tbody>
        {#each picks.value as pick (name(pick.film))}
          <tr>
            <td translate="no">{name(pick.film)}</td>
            <td>{i18n.t.group.outOf(pick.people, watchlists.length)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>
