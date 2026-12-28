<script lang="ts">
  // The comparison of two histories. A few of the films it names come with their poster, as
  // stickers: the first and last where you agree and where you clash, the bridge films and
  // the film pair.
  import { BANDS, type Band } from '#domain/film-pair.ts';
  import { catalogFilmOf, type FilmRecognition } from '#domain/film-recognition.ts';
  import type { Film, History, ImportError, Result } from '#domain/history.ts';
  import type { CodeError, SharedProfile } from '#domain/shared-profile.ts';
  import CodePicker from '#ui/CodePicker.svelte';
  import ExportPicker from '#ui/ExportPicker.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import type { Messages } from '#ui/i18n/en.ts';
  import { codeErrorMessage, importErrorMessage, letterboxdErrorMessage } from '#ui/messages.ts';
  import PersonPhoto from '#ui/PersonPhoto.svelte';
  import PosterSticker from '#ui/PosterSticker.svelte';
  import { pairPoster, postersAtTheEnds, postersAtTheTop } from '#ui/posters.ts';
  import { bringMyHistory, session } from '#ui/session.svelte.ts';
  import {
    type ComparedTaste,
    compareHistories,
    filmPairFor,
    openProfileCodeInAddress,
    posterOf,
    recognizeFilmsOf,
    tasteCompatibility,
    readLetterboxdUser,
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
    { status: 'working' } | { status: 'done'; result: ComparedTaste } | { status: 'unavailable' } | null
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
    notice = r.ok ? null : (t) => importErrorMessage(t, r.error, source, { codes: true });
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

  // A link someone sent carries their code after the #. It is opened once and taken out of the
  // address, so it does not stay in the history of the browser or get copied along by mistake.
  function openTheLink() {
    const opened = openProfileCodeInAddress(location.hash);
    if (!opened) return;
    history.replaceState(history.state, '', location.pathname + location.search);
    onOpenTheirCode(opened);
  }
  $effect(openTheLink);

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

  // Reading a username takes a while. If something else was brought meanwhile, an export, a code
  // or another username, that is what stays, and the old answer is dropped, its error too.
  let readingMine = $state(false);
  let askedMine = 0;
  async function readMyUsername(event: SubmitEvent) {
    event.preventDefault();
    const username = new FormData(event.currentTarget as HTMLFormElement).get('username');
    if (typeof username !== 'string' || username.trim() === '') return;
    const ask = ++askedMine;
    const before = session.history;
    readingMine = true;
    notice = null;
    const read = await readLetterboxdUser(username.trim());
    if (ask !== askedMine || session.history !== before) return;
    readingMine = false;
    if (read.ok) bringMyHistory(read.value);
    else notice = (t) => letterboxdErrorMessage(t, read.error);
  }

  let reading = $state(false);
  let askedTheirs = 0;
  async function readTheirUsername(event: SubmitEvent) {
    event.preventDefault();
    const username = new FormData(event.currentTarget as HTMLFormElement).get('username');
    if (typeof username !== 'string' || username.trim() === '') return;
    const ask = ++askedTheirs;
    const before = other;
    reading = true;
    notice = null;
    const read = await readLetterboxdUser(username.trim());
    if (ask !== askedTheirs || other !== before) return;
    reading = false;
    if (read.ok) other = read.value;
    else notice = (t) => letterboxdErrorMessage(t, read.error);
  }

  // The director cards that were turned, by the person's id: true while their films show.
  const turned = $state<Record<string, boolean>>({});

  const name = (f: Film) => (f.year === null ? f.title : `${f.title} (${f.year})`);
</script>

<Seo title={i18n.t.compare.pageTitle} description={i18n.t.compare.metaDescription} />

<!-- A link opened in this same tab changes only the part after the #, and the page stays. -->
<svelte:window onhashchange={openTheLink} />

{#snippet countsOf(x: ComparedTaste['inCommon'][number])}
  {@const m = i18n.t.compare.matches}
  <strong translate="no">{x.name}</strong>
  <!-- The full sentence is the accessible name; the numbers are what the eye reads. -->
  <p class="counts" aria-label={m.films(x.films.a, x.films.b)}>
    <b>{x.films.a}</b> {m.yours} · <b>{x.films.b}</b> {m.theirs}
  </p>
  {#if x.share}
    <p
      class="rarity"
      title={'below' in x.share
        ? m.below(x.share.below)
        : m.share(x.share.estimate, x.share.interval.low, x.share.interval.high)}
    >
      {'below' in x.share ? m.belowShort(x.share.below) : m.shareShort(x.share.estimate)}
    </p>
  {/if}
{/snippet}

{#snippet inCommonOf(list: ComparedTaste['inCommon'], heading: string, shape: 'card' | 'round')}
  {@const m = i18n.t.compare.matches}
  {#if list.length > 0}
    <h3 class="kicker">{heading}</h3>
    <ol class="people {shape === 'card' ? 'cards' : 'pills'}">
      {#each list as x, i (x.id)}
        {#if shape === 'card'}
          <!-- A card turns to name the films behind its two numbers. Undefined until it is
               first turned, so the cards do not all turn when the comparison arrives. -->
          {@const open = turned[x.id] === true}
          <li style:--tilt="{[-1.5, 1, -1][i % 3]}deg" class:turned={turned[x.id] !== undefined}>
            <div class="face front" hidden={open}>
              <PersonPhoto id={x.id} name={x.name} {shape} />
              <div class="who">{@render countsOf(x)}</div>
            </div>
            <div class="face back" id="films-of-{x.id}" hidden={!open}>
              <strong translate="no">{x.name}</strong>
              <p class="back-note">{m.filmsNote}</p>
              <div class="film-lists">
                {#each [['yours', m.yourFilms, x.titles.a], ['theirs', m.theirFilms, x.titles.b]] as const as [side, whose, films] (side)}
                  <div data-testid="films-{side}">
                    <h4>{whose}</h4>
                    <ul>
                      {#each films as film}
                        <li translate="no">{name(film)}</li>
                      {/each}
                    </ul>
                  </div>
                {/each}
              </div>
            </div>
            <button
              type="button"
              class="turn"
              aria-expanded={open}
              aria-controls="films-of-{x.id}"
              onclick={() => (turned[x.id] = !open)}
            >
              {open ? m.turnBack : m.seeFilms}
            </button>
          </li>
        {:else}
          <li>
            <PersonPhoto id={x.id} name={x.name} {shape} />
            <div class="who">{@render countsOf(x)}</div>
          </li>
        {/if}
      {/each}
    </ol>
  {/if}
{/snippet}

{#snippet favoritesColumn(
  heading: string,
  f: {
    director: { id: string; name: string; films: number } | null;
    cast: { id: string; name: string; films: number } | null;
  },
)}
  {@const m = i18n.t.compare.matches}
  <div class="side-ticket">
    <h3>{heading}</h3>
    {#each [[m.director, f.director], [m.actor, f.cast]] as const as [label, who] (label)}
      <div class="side-row">
        {#if who}<PersonPhoto id={who.id} name={who.name} shape="round" />{/if}
        <p>
          <span class="side-label">{label}</span><br />
          {#if who}
            <strong translate="no">{who.name}</strong><br />{m.favoriteFilms(who.films)}
          {:else}
            {m.noFavorite}
          {/if}
        </p>
      </div>
    {/each}
  </div>
{/snippet}

<!-- Every pair is in the page and only the named ones show: the browser asks for the five posters
     whatever the result is, so what it asks for does not tell which one came out. -->
{#snippet pairLines(named: Band[])}
  {#each BANDS as band (band)}
    {@const p = i18n.t.compare.pair.bands[band]}
    <p class="pair-line" hidden={!named.includes(band)}>
      <PosterSticker src={pairPoster(band)} loading="eager" tilt={band === 'friends' || band === 'rivals' ? -7 : 7} />
      <span><strong>{p.who}</strong> · <cite translate="no">{p.film} ({p.year})</cite> · {p.how}</span>
    </p>
  {/each}
{/snippet}

{#snippet ends(films: Film[])}
  {#each postersAtTheEnds(films, catalogOf) as poster, i (poster.id)}
    <PosterSticker src={posterOf(poster.id)} tilt={i === 0 ? -8 : 7} place={i === 0 ? 'top' : 'bottom'} />
  {/each}
{/snippet}

{#snippet favoritesList(films: Film[], none: string)}
  {@const top = postersAtTheTop(films, catalogOf, 3)}
  {#if top.length > 0}
    <div class="poster-row">
      {#each top as poster, i (poster.id)}
        <PosterSticker src={posterOf(poster.id)} tilt={[-3, 2, -1][i] ?? 0} place="big" />
      {/each}
    </div>
  {/if}
  <ol class="favorites">
    {#each films as w, i (name(w))}
      <li>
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
    <p>{i18n.t.compare.orYourUsername}</p>
    <!-- Sent before the page is ready, a form without a method would put the username in the
         address, and from there in the host's logs: by POST it never does. -->
    <form method="post" onsubmit={readMyUsername}>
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
    <ExportPicker onRead={onReadTheirs} onOpen={onOpenTheirCode} />
    <CodePicker onOpen={onOpenTheirCode} file={false} />
    <p>{i18n.t.compare.orTheirUsername}</p>
    <form method="post" onsubmit={readTheirUsername}>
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
      {#if place}
        {@const pair = filmPairFor(place)}
        <div class="film-pair" data-testid="film-pair">
          <h3>{i18n.t.compare.pair.heading}</h3>
          {#if pair.kind === 'between'}
            <p>{i18n.t.compare.pair.between}</p>
          {:else if pair.kind === 'too-soon'}
            <p>{i18n.t.compare.pair.tooSoon}</p>
          {/if}
          {@render pairLines(pair.kind === 'one' ? [pair.band] : pair.kind === 'between' ? [pair.from, pair.to] : [])}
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
      <dd>{i18n.t.numbers.count(c.onlyA)}</dd>
      <dt>{i18n.t.compare.both}</dt>
      <dd>{i18n.t.numbers.count(c.both)}</dd>
      <dt>{i18n.t.compare.onlyOther}</dt>
      <dd>{i18n.t.numbers.count(c.onlyB)}</dd>
    </dl>

    <h2>{i18n.t.compare.ofRatedByBoth(c.ratedByBoth)}</h2>
    <dl>
      <dt>{i18n.t.compare.youHigher}</dt>
      <dd>{i18n.t.numbers.count(c.aHigher)}</dd>
      <dt>{i18n.t.compare.same}</dt>
      <dd>{i18n.t.numbers.count(c.equal)}</dd>
      <dt>{i18n.t.compare.otherHigher}</dt>
      <dd>{i18n.t.numbers.count(c.bHigher)}</dd>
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
            <tr><td translate="no">{name(p.film)}</td><td>{i18n.t.numbers.stars(p.a)}</td><td>{i18n.t.numbers.stars(p.b)}</td></tr>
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
            <tr><td translate="no">{name(p.film)}</td><td>{i18n.t.numbers.stars(p.a)}</td><td>{i18n.t.numbers.stars(p.b)}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  {#if compatibility?.status === 'done'}
    {@const result = compatibility.result}
    {@const m = i18n.t.compare.matches}
    <section class="wide" data-testid="matches">
      <h2>{m.heading}</h2>
      {#if result.inCommon.length === 0}
        <p>{m.none}</p>
      {:else}
        <p>{m.intro}</p>
        {#if !result.rarityKnown}
          <p role="status">{m.unavailable}</p>
        {/if}
        {@render inCommonOf(result.inCommon.filter((x) => x.kind === 'directors'), m.directors, 'card')}
        {@render inCommonOf(result.inCommon.filter((x) => x.kind === 'cast'), m.cast, 'round')}
      {/if}
    </section>

    <section class="wide" data-testid="side-by-side">
      <h2>{m.sideBySide}</h2>
      <p>{m.sideBySideIntro}</p>
      <div class="side-by-side">
        {@render favoritesColumn(m.you, result.favorites.a)}
        {@render favoritesColumn(m.them, result.favorites.b)}
      </div>
    </section>
  {/if}

  {#if compatibility?.status === 'done'}
    {@const { forA, forB } = compatibility.result.bridges}
    {#if forA || forB}
      <section class="wide" data-testid="bridge">
        <h2>{i18n.t.compare.bridge.heading}</h2>
        <p>{i18n.t.compare.bridge.intro}</p>
        <div class="bridge-duo">
          <div class="bridge-side">
            <h3 class="kicker">{i18n.t.compare.bridge.forYou}</h3>
            {#if forA}
              {@const s = forA.stars}
              {@const poster = catalogOf(forA.film)}
              {#if poster?.tmdbId}<PosterSticker src={posterOf(poster.id)} tilt={-4} place="big" />{/if}
              <p class="bridge-title" translate="no" data-testid="bridge-for-you">{name(forA.film)}</p>
              <p>
                {s ? i18n.t.compare.bridge.theirs(s.estimate, s.interval.low, s.interval.high) : i18n.t.compare.bridge.theirsUnrated}
              </p>
            {:else}
              <p>{i18n.t.compare.bridge.noneForYou}</p>
            {/if}
          </div>
          <p class="bridge-swap" aria-hidden="true">⇄</p>
          <div class="bridge-side other">
            <h3 class="kicker">{i18n.t.compare.bridge.forThem}</h3>
            {#if forB}
              {@const s = forB.stars}
              {@const poster = catalogOf(forB.film)}
              {#if poster?.tmdbId}<PosterSticker src={posterOf(poster.id)} tilt={4} place="big" />{/if}
              <p class="bridge-title" translate="no" data-testid="bridge-for-them">{name(forB.film)}</p>
              <p>
                {s ? i18n.t.compare.bridge.yours(s.estimate, s.interval.low, s.interval.high) : i18n.t.compare.bridge.yoursUnrated}
              </p>
            {:else}
              <p>{i18n.t.compare.bridge.noneForThem}</p>
            {/if}
          </div>
        </div>
      </section>
    {/if}
  {/if}

  <div class="wide favorites-duo">
    <section data-testid="my-favorites">
      <h2>{i18n.t.compare.yourFavorites}</h2>
      {@render favoritesList(favorites?.favoritesOfA ?? [], i18n.t.compare.noneOfYours)}
    </section>

    <section data-testid="their-favorites">
      <h2>{i18n.t.compare.theirFavorites}</h2>
      {@render favoritesList(favorites?.favoritesOfB ?? [], i18n.t.compare.noneOfTheirs)}
    </section>
  </div>
{/if}
