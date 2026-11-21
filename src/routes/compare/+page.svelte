<script lang="ts">
  // Minimal page for the comparison. The design comes with the visual direction.
  import type { TasteComparison } from '#domain/compare-taste.ts';
  import type { Film, History, ImportError, Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import CodePicker from '#ui/CodePicker.svelte';
  import ExportPicker from '#ui/ExportPicker.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import type { Messages } from '#ui/i18n/en.ts';
  import { codeErrorMessage, importErrorMessage, letterboxdErrorMessage } from '#ui/messages.ts';
  import { bringMyHistory, session } from '#ui/session.svelte.ts';
  import { compareHistories, readLetterboxdUser, tasteCompatibility } from '../../composition.ts';

  const i18n = useI18n();
  let other = $state<History | null>(null);
  // Kept as a function of the catalog, like every other message.
  let notice = $state<((t: Messages) => string) | null>(null);

  const comparison = $derived(
    session.history && other ? compareHistories(session.history, other) : null,
  );

  // The compatibility needs the catalog and the population, so it arrives after the rest.
  let compatibility = $state<
    { status: 'working' } | { status: 'done'; result: TasteComparison } | { status: 'unavailable' } | null
  >(null);
  let asked = 0;
  $effect(() => {
    const mine = session.history;
    const theirs = other;
    if (!mine || !theirs) {
      compatibility = null;
      return;
    }
    const ask = ++asked;
    compatibility = { status: 'working' };
    tasteCompatibility(mine, theirs).then((r) => {
      // Another history may have been brought in while this one was being worked out.
      if (ask !== asked) return;
      compatibility = r.ok ? { status: 'done', result: r.value } : { status: 'unavailable' };
    });
  });

  function onReadMine(r: Result<History, ImportError>, source: History['source']) {
    notice = r.ok ? null : (t) => importErrorMessage(t, r.error, source);
    if (r.ok) bringMyHistory(r.value);
  }

  function onReadTheirs(r: Result<History, ImportError>, source: History['source']) {
    notice = r.ok ? null : (t) => importErrorMessage(t, r.error, source);
    if (r.ok) other = r.value;
  }

  function onOpenTheirCode(r: Result<SharedProfile, CodeError>) {
    if (!r.ok) notice = (t) => codeErrorMessage(t, r.error);
    else if (r.value.level === 'watchlist') notice = (t) => t.compare.watchlistOnlyCode;
    else {
      notice = null;
      other = r.value.history;
    }
  }

  let readingMine = $state(false);
  async function readMyUsername(event: SubmitEvent) {
    event.preventDefault();
    const username = new FormData(event.currentTarget as HTMLFormElement).get('username');
    if (typeof username !== 'string' || username.trim() === '') return;
    readingMine = true;
    notice = null;
    const read = await readLetterboxdUser(username.trim());
    readingMine = false;
    if (read.ok) bringMyHistory(read.value);
    else notice = (t) => letterboxdErrorMessage(t, read.error);
  }

  let reading = $state(false);
  async function readTheirUsername(event: SubmitEvent) {
    event.preventDefault();
    const username = new FormData(event.currentTarget as HTMLFormElement).get('username');
    if (typeof username !== 'string' || username.trim() === '') return;
    reading = true;
    notice = null;
    const read = await readLetterboxdUser(username.trim());
    reading = false;
    if (read.ok) other = read.value;
    else notice = (t) => letterboxdErrorMessage(t, read.error);
  }

  const name = (f: Film) => (f.year === null ? f.title : `${f.title} (${f.year})`);
</script>

<svelte:head>
  <title>{i18n.t.compare.pageTitle}</title>
</svelte:head>

<h1>{i18n.t.compare.heading}</h1>
<p>{i18n.t.compare.intro}</p>

<section>
  <h2>{i18n.t.compare.you}</h2>
  {#if session.history}
    <p data-testid="mine-ready">{i18n.t.compare.yoursReady(session.history.watched.length)}</p>
  {:else}
    <ExportPicker onRead={onReadMine} />
    <p>{i18n.t.compare.orYourUsername}</p>
    <form onsubmit={readMyUsername}>
      <label>
        {i18n.t.compare.yourUsernameLabel}
        <input name="username" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" />
      </label>
      <button type="submit">{i18n.t.compare.readYourUsername}</button>
    </form>
    {#if readingMine}
      <p role="status">{i18n.t.compare.readingYourUsername}</p>
    {/if}
  {/if}
</section>

<section>
  <h2>{i18n.t.compare.other}</h2>
  {#if other}
    <p data-testid="theirs-ready">{i18n.t.compare.theirsReady(other.watched.length)}</p>
  {:else}
    <CodePicker onOpen={onOpenTheirCode} />
    <p>{i18n.t.compare.orTheirExport}</p>
    <ExportPicker onRead={onReadTheirs} />
    <p>{i18n.t.compare.orTheirUsername}</p>
    <form onsubmit={readTheirUsername}>
      <label>
        {i18n.t.compare.usernameLabel}
        <input name="username" type="text" autocomplete="off" autocapitalize="none" spellcheck="false" />
      </label>
      <button type="submit">{i18n.t.compare.readUsername}</button>
    </form>
    {#if reading}
      <p role="status">{i18n.t.compare.readingUsername}</p>
    {/if}
  {/if}
</section>

{#if notice}
  <p role="alert">{notice(i18n.t)}</p>
{/if}

{#if comparison}
  {@const c = comparison.counts}
  {#if session.recognition?.status === 'unavailable'}
    <p role="status">{i18n.t.compare.noCatalog}</p>
  {/if}
  <section class="sticker" data-testid="compatibility">
    <h2>{i18n.t.compare.compatibilityHeading}</h2>
    {#if compatibility?.status === 'done'}
      {@const c = compatibility.result.compatibility}
      {@const place = compatibility.result.place}
      <p class="big-number" data-testid="compatibility-value">{i18n.t.compare.compatibilityValue(c.estimate)}</p>
      <p>{i18n.t.compare.compatibilityInterval(c.interval.low, c.interval.high)}</p>
      {#if place}
        <p>{i18n.t.compare.amongPairs(place.estimate, place.interval.low, place.interval.high)}</p>
      {/if}
      <p>{i18n.t.compare.compatibilityMeaning}</p>
    {:else if compatibility?.status === 'unavailable'}
      <p role="status">{i18n.t.compare.compatibilityUnavailable}</p>
    {:else}
      <p role="status">{i18n.t.compare.compatibilityLoading}</p>
    {/if}
  </section>

  <section data-testid="counts">
    <h2>{i18n.t.compare.whatYouWatched}</h2>
    <dl>
      <dt>{i18n.t.compare.onlyYou}</dt>
      <dd>{c.onlyA}</dd>
      <dt>{i18n.t.compare.both}</dt>
      <dd>{c.both}</dd>
      <dt>{i18n.t.compare.onlyOther}</dt>
      <dd>{c.onlyB}</dd>
    </dl>

    <h2>{i18n.t.compare.ofRatedByBoth(c.ratedByBoth)}</h2>
    <dl>
      <dt>{i18n.t.compare.youHigher}</dt>
      <dd>{c.aHigher}</dd>
      <dt>{i18n.t.compare.same}</dt>
      <dd>{c.equal}</dd>
      <dt>{i18n.t.compare.otherHigher}</dt>
      <dd>{c.bHigher}</dd>
    </dl>
    <p>{i18n.t.compare.countsNote}</p>
  </section>

  <section data-testid="agree">
    <h2>{i18n.t.compare.agreeHeading}</h2>
    {#if comparison.agree.length === 0}
      <p>{i18n.t.compare.noAgreements}</p>
    {:else}
      <table>
        <thead>
          <tr>
            <th>{i18n.t.compare.film}</th>
            <th>{i18n.t.compare.you}</th>
            <th>{i18n.t.compare.other}</th>
          </tr>
        </thead>
        <tbody>
          {#each comparison.agree as p (name(p.film))}
            <tr><td translate="no">{name(p.film)}</td><td>{p.a}</td><td>{p.b}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  <section data-testid="clash">
    <h2>{i18n.t.compare.clashHeading}</h2>
    {#if comparison.clash.length === 0}
      <p>{i18n.t.compare.noClashes}</p>
    {:else}
      <table>
        <thead>
          <tr>
            <th>{i18n.t.compare.film}</th>
            <th>{i18n.t.compare.you}</th>
            <th>{i18n.t.compare.other}</th>
          </tr>
        </thead>
        <tbody>
          {#each comparison.clash as p (name(p.film))}
            <tr><td translate="no">{name(p.film)}</td><td>{p.a}</td><td>{p.b}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  <section data-testid="my-favorites">
    <h2>{i18n.t.compare.yourFavorites}</h2>
    <ol>
      {#each comparison.favoritesOfA as w (name(w))}
        <li translate="no">{name(w)}</li>
      {:else}
        <li>{i18n.t.compare.noneOfYours}</li>
      {/each}
    </ol>
  </section>

  <section data-testid="their-favorites">
    <h2>{i18n.t.compare.theirFavorites}</h2>
    <ol>
      {#each comparison.favoritesOfB as w (name(w))}
        <li translate="no">{name(w)}</li>
      {:else}
        <li>{i18n.t.compare.noneOfTheirs}</li>
      {/each}
    </ol>
  </section>
{/if}
