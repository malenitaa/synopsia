<script lang="ts">
  // The showtimes of the week as a wall of posters, each with its next screening, one city at a
  // time and maybe one of its neighborhoods or the towns around it, and one day. With an export,
  // in the order of the person's taste: the place and the day only filter. What is picked stays
  // on the page, it is not stored nor sent, and no location is asked of the browser.
  import {
    areasOf,
    type Billboard,
    citiesOf,
    clockInBuenosAires,
    daysOf,
    type FilmOnTheBill,
    filmFrom,
    filmIn,
    type OrderedBill,
    type PlacePick,
    titleIn,
  } from '#domain/showtimes.ts';
  import type { Recommendation } from '#domain/recommendations.ts';
  import BillPoster from '#ui/BillPoster.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Picker from '#ui/Picker.svelte';
  import ScreeningsDialog from '#ui/ScreeningsDialog.svelte';
  import Seo from '#ui/Seo.svelte';
  import { session } from '#ui/session.svelte.ts';
  import { orderTheBillFor, showtimesOfTheWeek } from '../../composition.ts';

  const i18n = useI18n();

  let bill = $state<
    { status: 'loading' } | { status: 'done'; billboard: Billboard } | { status: 'unavailable' }
  >({ status: 'loading' });
  let city = $state<string | null>(null);
  const ANYWHERE = { part: null, area: null };
  let where = $state.raw<Omit<PlacePick, 'city'>>(ANYWHERE);
  let day = $state<string | null>(null);
  // Kept up to date while the page is open, so a screening goes away when it starts.
  let now = $state.raw(clockInBuenosAires(new Date()));
  function readClock() {
    const read = clockInBuenosAires(new Date());
    if (read.time !== now.time || read.day !== now.day) now = read;
  }
  $effect(() => {
    const timer = setInterval(readClock, 10_000);
    return () => clearInterval(timer);
  });
  // The film whose screenings are open, with every day of them.
  let open = $state<{ film: FilmOnTheBill; stars: Recommendation['stars'] } | null>(null);
  let order = $state<
    { status: 'working' } | { status: 'done'; ordered: OrderedBill } | { status: 'unavailable' } | null
  >(null);

  $effect(() => {
    showtimesOfTheWeek().then((r) => {
      bill = r.ok ? { status: 'done', billboard: r.value } : { status: 'unavailable' };
    });
  });

  let asked = 0;
  $effect(() => {
    const history = session.history;
    const billboard = bill.status === 'done' ? bill.billboard : null;
    if (!history || !billboard) {
      order = null;
      return;
    }
    const ask = ++asked;
    order = { status: 'working' };
    orderTheBillFor(billboard, history).then((ordered) => {
      // Another export may have been brought in while this one was being worked out.
      if (ask !== asked) return;
      order = ordered ? { status: 'done', ordered } : { status: 'unavailable' };
    });
  });

  // The site starts in Buenos Aires, the city the sources cover first.
  const HOME_CITY = 'Buenos Aires';
  const pickedCity = (cities: string[]) =>
    city !== null && cities.includes(city)
      ? city
      : cities.includes(HOME_CITY)
        ? HOME_CITY
        : (cities[0] ?? HOME_CITY);

  const dayName = (d: string) => (d === now.day ? i18n.t.showtimes.today : i18n.t.showtimes.day(d));

  // The bill comes by its English titles; what is read in Spanish goes by the Spanish ones.
  const byTitle = (a: { all: FilmOnTheBill }, b: { all: FilmOnTheBill }) =>
    titleIn(a.all, i18n.locale).localeCompare(titleIn(b.all, i18n.locale), i18n.locale);

  const when = (updated: string) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(updated)
      ? `${i18n.t.showtimes.day(updated.slice(0, 10))}, ${updated.slice(11, 16)}`
      : updated;
</script>

<!-- A phone stops the timer of a page in the background. -->
<svelte:document onvisibilitychange={readClock} />

<Seo title={i18n.t.showtimes.pageTitle} description={i18n.t.showtimes.metaDescription} />

{#snippet film(f: FilmOnTheBill, all: FilmOnTheBill, recommendation: Recommendation | null)}
  {@const next = f.screenings[0]}
  {@const stars = recommendation?.stars ?? null}
  <li class="film">
    <BillPoster film={f} {stars} />
    <strong class="title" translate="no">{titleIn(f, i18n.locale)}{f.year === null ? '' : ` (${f.year})`}</strong>
    <button type="button" class="stub" aria-haspopup="dialog" onclick={() => (open = { film: all, stars })}>
      {#if next}
        <span class="next">{dayName(next.day)}, {next.time}</span>
        <span class="where" translate="no">{next.cinema}</span>
      {/if}
      <span class="more">{i18n.t.showtimes.more(f.screenings.length - 1)}</span>
    </button>
  </li>
{/snippet}

<div class="wide showtimes">
  <h1>{i18n.t.showtimes.heading}</h1>

  {#if bill.status === 'loading'}
    <p role="status">{i18n.t.showtimes.loading}</p>
  {:else if bill.status === 'unavailable'}
    <p role="status">{i18n.t.showtimes.unavailable}</p>
    <p>{i18n.t.showtimes.pickAmongFilms}</p>
    <ul data-testid="pick-among-films">
      <li><a href={i18n.href('/recommendations')}>{i18n.t.nav.recommendations}</a></li>
      <li><a href={i18n.href('/similar')}>{i18n.t.nav.similar}</a></li>
      <li><a href={i18n.href('/dice')}>{i18n.t.nav.dice}</a></li>
    </ul>
  {:else}
    {@const billboard = bill.billboard}
    {@const cities = citiesOf(billboard.cinemas)}
    {@const here = pickedCity(cities)}
    {@const parts = areasOf(billboard.cinemas, here)}
    {@const places = [
      { heading: null, options: [{ value: '', label: i18n.t.showtimes.everywhere(here) }] },
      ...parts.map(({ part, areas }) => ({
        heading: i18n.t.showtimes.parts[part],
        options: [
          { value: part, label: i18n.t.showtimes.wholePart[part] },
          ...areas.map((area) => ({ value: `${part}|${area}`, label: area, name: true })),
        ],
      })),
    ]}
    {@const pick = { city: here, ...where }}
    {@const days = daysOf(billboard.films, now)}
    {@const pickedDay = day !== null && days.includes(day) ? day : null}
    {@const onShow = (f: FilmOnTheBill) => {
      const placed = filmIn(f, billboard.cinemas, pick);
      const all = placed && filmFrom(placed, now, null);
      const onDay = all && filmFrom(all, now, pickedDay);
      return all && onDay ? [{ film: onDay, all }] : [];
    }}
    {@const shown = (films: FilmOnTheBill[]) => films.flatMap(onShow).sort(byTitle)}

    {#if days.length > 0}
      <div class="days" role="group" aria-label={i18n.t.showtimes.dayLabel}>
        <button type="button" aria-pressed={pickedDay === null} onclick={() => (day = null)}
          >{i18n.t.showtimes.anyDay}</button
        >
        {#each days as d (d)}
          <button type="button" aria-pressed={pickedDay === d} onclick={() => (day = d)}>{dayName(d)}</button>
        {/each}
      </div>
    {/if}
    <div class="place" data-testid="place">
      {#if cities.length > 1}
        <Picker
          label={i18n.t.showtimes.city}
          groups={[{ heading: null, options: cities.map((c) => ({ value: c, label: c, name: true })) }]}
          value={here}
          onpick={(picked) => {
            city = picked;
            where = ANYWHERE;
          }}
        />
      {/if}
      {#if parts.some((p) => p.areas.length > 0)}
        <Picker
          label={i18n.t.showtimes.area}
          groups={places}
          value={[where.part, where.area].filter((x) => x !== null).join('|')}
          onpick={(picked) => {
            const [part, area = null] = picked.split('|');
            where = { part: parts.find((p) => p.part === part)?.part ?? null, area };
          }}
        />
      {/if}
    </div>
    {#if billboard.missing.length > 0}
      <p>{i18n.t.showtimes.missing(...billboard.missing)}</p>
    {/if}

    {#if days.length === 0}
      <p>{i18n.t.showtimes.nothingOn}</p>
    {:else if shown(billboard.films).length === 0}
      <p>{i18n.t.showtimes.nothingHere}</p>
    {:else if order?.status === 'done'}
      {@const ranked = order.ordered.ranked.flatMap((r) => onShow(r.film).map((f) => ({ ...r, ...f })))}
      {@const rest = shown(order.ordered.rest)}
      {#if ranked.length > 0}
        <h2>{i18n.t.showtimes.orderedHeading}</h2>
        <p>
          {ranked.some((r) => r.recommendation.stars !== null)
            ? i18n.t.showtimes.ordered
            : i18n.t.showtimes.noRatings}
        </p>
        <ol class="wall" data-testid="showtimes-ranked">
          {#each ranked as r (r.recommendation.film.id)}{@render film(r.film, r.all, r.recommendation)}{/each}
        </ol>
      {/if}
      {#if rest.length > 0}
        <h2>{i18n.t.showtimes.alsoOnHeading}</h2>
        <p>{i18n.t.showtimes.alsoOn}</p>
        <ul class="wall" data-testid="showtimes-rest">
          {#each rest as f (f.all.catalog?.id ?? `${f.all.title}|${f.all.year}`)}{@render film(f.film, f.all, null)}{/each}
        </ul>
      {/if}
    {:else}
      {#if !session.history}
        <p>{i18n.t.showtimes.needExport} <a href={i18n.href('/import')}>{i18n.t.nav.import}</a></p>
      {:else if order?.status === 'working'}
        <p role="status">{i18n.t.showtimes.ordering}</p>
      {:else if order?.status === 'unavailable'}
        <p role="status">{i18n.t.showtimes.orderUnavailable}</p>
      {/if}
      <ul class="wall" data-testid="showtimes">
        {#each shown(billboard.films) as f (f.all.catalog?.id ?? `${f.all.title}|${f.all.year}`)}{@render film(f.film, f.all, null)}{/each}
      </ul>
    {/if}

    <p class="credit">
      {i18n.t.showtimes.creditBefore}{#each billboard.credits as c, i}{i18n.t.showtimes.creditSeparator(
          i,
          billboard.credits.length,
        )}<a href={c.url} rel="noopener">{c.name}</a
        >{/each}{i18n.t.showtimes.creditAfter(when(billboard.updated))}
    </p>

    {#if open}
      {@const toCome = filmFrom(open.film, now, null)}
      {#if toCome}
        <ScreeningsDialog
          film={toCome}
          stars={open.stars}
          cinemas={billboard.cinemas}
          {now}
          day={pickedDay}
          onclose={() => (open = null)}
        />
      {/if}
    {/if}
  {/if}
</div>

<style>
  /* The wall is wide; what is read stays at the measure of every page. */
  .showtimes > p {
    max-width: var(--measure);
  }

  .days {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    margin-block: 28px 18px;
  }
  .days button {
    font-size: 14px;
    letter-spacing: 0;
    text-transform: none;
    min-height: 46px;
    padding: 0 15px;
    background: var(--paper);
    box-shadow: none;
  }
  .days button[aria-pressed="true"],
  .days button:hover {
    background: var(--highlight);
  }
  .days button[aria-pressed="true"] {
    box-shadow: 4px 4px 0 var(--shadow);
  }

  .place {
    display: flex;
    flex-wrap: wrap;
    gap: 14px 20px;
    margin-block: 0 24px;
  }
  .place > :global(*) {
    flex: 0 1 300px;
    min-width: 0;
  }

  .wall {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(200px, 44%), 1fr));
    gap: 44px clamp(18px, 2.4vw, 32px);
    margin-block: 40px 16px;
    padding-left: 0;
    list-style: none;
  }
  .film {
    --tilt: -1.5deg;
    position: relative;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 0;
  }
  .film:nth-child(even) {
    --tilt: 1.5deg;
    --card: var(--highlight);
  }

  .title {
    display: block;
    min-height: 42px;
    margin: 18px 0 10px;
    font: 400 18px / 1.15 var(--display);
    overflow-wrap: anywhere;
  }

  .stub {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: auto;
    padding: 12px;
    border-radius: 8px;
    background: var(--paper);
    font: 400 13px / 1.35 var(--text);
    letter-spacing: 0;
    text-align: left;
    text-transform: none;
  }
  .stub:hover {
    background: var(--highlight);
  }
  /* The whole card opens the film, poster included. */
  .stub::after {
    content: "";
    position: absolute;
    inset: 0;
  }
  .next {
    font: 400 17px / 1.15 var(--display);
  }
  .where {
    min-height: 35px;
    font-size: 13px;
    line-height: 1.35;
  }
  .more {
    margin-top: 5px;
    padding-top: 8px;
    border-top: 2px dashed var(--ink);
    font-size: 13px;
    line-height: 1.3;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  .credit {
    margin-top: 56px;
    font-size: 13px;
  }
</style>
