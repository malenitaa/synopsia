<script lang="ts">
  // The comparison of two histories. A few of the films it names come with their poster, as
  // stickers: the first and last where you agree and where you clash, the bridge film and the
  // film pair.
  import type { TasteComparison } from '#domain/compare-taste.ts';
  import type { Band } from '#domain/film-pair.ts';
  import { catalogFilmOf, type FilmRecognition } from '#domain/film-recognition.ts';
  import type { Film, History, ImportError, Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import CodePicker from '#ui/CodePicker.svelte';
  import ExportPicker from '#ui/ExportPicker.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import type { Messages } from '#ui/i18n/en.ts';
  import { codeErrorMessage, importErrorMessage } from '#ui/messages.ts';
  import PosterSticker from '#ui/PosterSticker.svelte';
  import { PAIR_FILMS, postersAtTheEnds, postersAtTheTop } from '#ui/posters.ts';
  import { bringMyHistory, session } from '#ui/session.svelte.ts';
  import {
    compareHistories,
    filmPairFor,
    recognizeFilmsOf,
    tasteCompatibility,
  } from '../../composition.ts';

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

  // The other person's films in the catalog, only to find their posters. Yours are in the
  // session already.
  let theirRecognition = $state<FilmRecognition | null>(null);
  $effect(() => {
    const theirs = other;
    theirRecognition = null;
    if (!theirs) return;
    recognizeFilmsOf(theirs).then((r) => {
      if (other === theirs && r.ok) theirRecognition = r.value;
    });
  });
  const catalogOf = (film: Film) =>
    catalogFilmOf(session.recognition?.status === 'done' ? session.recognition.films : null, film) ??
    catalogFilmOf(theirRecognition, film);

  // Once the taste profiles are in, the favorites come ordered by how much the other person
  // would probably like them; until then, or without them, by the ratings alone.
  const favorites = $derived(compatibility?.status === 'done' ? compatibility.result : comparison);

  const name = (f: Film) => (f.year === null ? f.title : `${f.title} (${f.year})`);
</script>

<svelte:head>
  <title>{i18n.t.compare.pageTitle}</title>
</svelte:head>

{#snippet pairLine(band: Band)}
  {@const p = i18n.t.compare.pair.bands[band]}
  <p class="pair-line">
    <PosterSticker id={PAIR_FILMS[band]} tilt={band === 'friends' || band === 'rivals' ? -7 : 7} />
    <span><strong>{p.who}</strong> · <cite translate="no">{p.film} ({p.year})</cite> · {p.how}</span>
  </p>
{/snippet}

{#snippet ends(films: Film[])}
  {#each postersAtTheEnds(films, catalogOf) as poster, i (poster.id)}
    <PosterSticker id={poster.id} tilt={i === 0 ? -8 : 7} place={i === 0 ? 'top' : 'bottom'} />
  {/each}
{/snippet}

{#snippet favoritesList(films: Film[], none: string)}
  {@const top = postersAtTheTop(films, catalogOf)}
  <ol class="favorites">
    {#each films as w, i (name(w))}
      {@const poster = top.find((p) => p.title === w.title)}
      <li>
        {#if poster}<PosterSticker id={poster.id} tilt={i % 2 === 0 ? -6 : 6} />{/if}
        <span translate="no">{name(w)}</span>
        {#if i === 0}
          <span class="must-watch">
            <svg viewBox="0 0 28 16" aria-hidden="true">
              <ellipse cx="7" cy="8" rx="6" ry="7" fill="#fff" stroke="#121212" stroke-width="1.6" />
              <ellipse cx="21" cy="8" rx="6" ry="7" fill="#fff" stroke="#121212" stroke-width="1.6" />
              <circle cx="9" cy="9" r="2.6" fill="#121212" />
              <circle cx="23" cy="9" r="2.6" fill="#121212" />
            </svg>
            {i18n.t.compare.mustWatch}
          </span>
        {/if}
      </li>
    {:else}
      <li>{none}</li>
    {/each}
  </ol>
{/snippet}

<h1>{i18n.t.compare.heading}</h1>
<p>{i18n.t.compare.intro}</p>

<section>
  <h2>{i18n.t.compare.you}</h2>
  {#if session.history}
    <p data-testid="mine-ready">{i18n.t.compare.yoursReady(session.history.watched.length)}</p>
  {:else}
    <ExportPicker onRead={onReadMine} />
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
      {#if place}
        {@const pair = filmPairFor(place)}
        <div class="film-pair" data-testid="film-pair">
          <h3>{i18n.t.compare.pair.heading}</h3>
          {#if pair.kind === 'one'}
            {@render pairLine(pair.band)}
          {:else if pair.kind === 'between'}
            <p>{i18n.t.compare.pair.between}</p>
            {@render pairLine(pair.from)}
            {@render pairLine(pair.to)}
          {:else}
            <p>{i18n.t.compare.pair.tooSoon}</p>
          {/if}
        </div>
      {/if}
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

  <section class="framed" data-testid="agree">
    <h2>{i18n.t.compare.agreeHeading}</h2>
    {@render ends(comparison.agree.map((p) => p.film))}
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

  <section class="framed" data-testid="clash">
    <h2>{i18n.t.compare.clashHeading}</h2>
    {@render ends(comparison.clash.map((p) => p.film))}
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

  {#if compatibility?.status === 'done' && compatibility.result.bridge}
    {@const bridge = compatibility.result.bridge}
    {@const s = bridge.stars}
    <section data-testid="bridge">
      <h2>{i18n.t.compare.bridge.heading}</h2>
      <p>{i18n.t.compare.bridge.intro}</p>
      <p class="bridge-title" translate="no">
        {#if catalogOf(bridge.film)?.tmdbId}
          <PosterSticker id={catalogOf(bridge.film)?.id ?? ''} tilt={-6} place="beside" />
        {/if}
        {name(bridge.film)}
      </p>
      <p>
        {#if bridge.from === 'a'}
          {s ? i18n.t.compare.bridge.yours(s.estimate, s.interval.low, s.interval.high) : i18n.t.compare.bridge.yoursUnrated}
        {:else}
          {s ? i18n.t.compare.bridge.theirs(s.estimate, s.interval.low, s.interval.high) : i18n.t.compare.bridge.theirsUnrated}
        {/if}
      </p>
    </section>
  {/if}

  <section data-testid="my-favorites">
    <h2>{i18n.t.compare.yourFavorites}</h2>
    {@render favoritesList(favorites?.favoritesOfA ?? [], i18n.t.compare.noneOfYours)}
  </section>

  <section data-testid="their-favorites">
    <h2>{i18n.t.compare.theirFavorites}</h2>
    {@render favoritesList(favorites?.favoritesOfB ?? [], i18n.t.compare.noneOfTheirs)}
  </section>
{/if}
