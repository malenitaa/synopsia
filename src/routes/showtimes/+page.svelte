<script lang="ts">
  // The showtimes of the week as a wall of posters, each with its next screening, one city at a
  // time and maybe one of its zones and one day. With an export, in the order of the person's
  // taste: the place and the day only filter. What is picked stays on the page, it is not stored
  // nor sent, and no location is asked of the browser.
  import {
    type Billboard,
    citiesOf,
    clockInBuenosAires,
    daysOf,
    type FilmOnTheBill,
    filmFrom,
    filmIn,
    type OrderedBill,
    type Zone,
    zonesOf,
  } from '#domain/showtimes.ts';
  import type { Recommendation } from '#domain/recommendations.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { session } from '#ui/session.svelte.ts';
  import { orderTheBillFor, posterOf, showtimesOfTheWeek } from '../../composition.ts';

  const i18n = useI18n();

  let bill = $state<
    { status: 'loading' } | { status: 'done'; billboard: Billboard } | { status: 'unavailable' }
  >({ status: 'loading' });
  let city = $state<string | null>(null);
  let zone = $state<Zone | null>(null);
  let day = $state<string | null>(null);
  // Read once, when the page opens: a screening does not vanish while someone looks at it.
  const now = clockInBuenosAires(new Date());
  // The posters TMDB could not give: the title takes their place.
  let posterless = $state<string[]>([]);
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

  /** The screenings of a film, by cinema and then by day, in order, with the cinema's page. */
  function byCinema(film: FilmOnTheBill) {
    const cinemas = new Map<string, { link: string | undefined; days: Map<string, string[]> }>();
    for (const s of film.screenings) {
      const cinema = cinemas.get(s.cinema) ?? { link: s.link, days: new Map<string, string[]>() };
      cinemas.set(s.cinema, cinema);
      cinema.days.set(s.day, [...(cinema.days.get(s.day) ?? []), s.time]);
    }
    return [...cinemas].map(([cinema, { link, days }]) => ({ cinema, link, days: [...days] }));
  }

  // The site starts in Buenos Aires, the city the sources cover first.
  const HOME_CITY = 'Buenos Aires';
  const pickedCity = (cities: string[]) =>
    city !== null && cities.includes(city)
      ? city
      : cities.includes(HOME_CITY)
        ? HOME_CITY
        : (cities[0] ?? HOME_CITY);

  const dayName = (d: string) => (d === now.day ? i18n.t.showtimes.today : i18n.t.showtimes.day(d));

  const when = (updated: string) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(updated)
      ? `${i18n.t.showtimes.day(updated.slice(0, 10))}, ${updated.slice(11, 16)}`
      : updated;
</script>

<Seo title={i18n.t.showtimes.pageTitle} description={i18n.t.showtimes.metaDescription} />

{#snippet film(f: FilmOnTheBill, recommendation: Recommendation | null)}
  {@const next = f.screenings[0]}
  {@const stars = recommendation?.stars}
  {@const poster = f.catalog?.tmdbId && !posterless.includes(f.catalog.id) ? f.catalog.id : null}
  <li class="film">
    <div class="poster" class:titled={!poster}>
      {#if poster}
        <img
          src={posterOf(poster)}
          alt=""
          width="342"
          height="513"
          loading="lazy"
          onerror={() => posterless.push(poster)}
        />
      {:else}
        <span translate="no" aria-hidden="true">{f.title}</span>
      {/if}
      {#if stars}
        <span class="prediction">
          <span class="unseen"
            >{i18n.t.recommendations.predicted(stars.estimate, stars.interval.low, stars.interval.high)}</span
          >
          <span class="estimate" aria-hidden="true">{i18n.t.showtimes.estimate(stars.estimate)}</span>
          <span aria-hidden="true">{i18n.t.showtimes.range(stars.interval.low, stars.interval.high)}</span>
        </span>
      {/if}
    </div>
    <strong class="title" translate="no">{f.title}{f.year === null ? '' : ` (${f.year})`}</strong>
    <details class="stub">
      <summary>
        {#if next}
          <span class="next">{dayName(next.day)}, {next.time}</span>
          <span class="where" translate="no">{next.cinema}</span>
        {/if}
        <span class="more">{i18n.t.showtimes.more(f.screenings.length - 1)}</span>
      </summary>
      <ul class="screenings">
        {#each byCinema(f) as c (c.cinema)}
          <li>
            {#if c.link}
              <a class="cinema" translate="no" href={c.link} rel="noopener">{c.cinema}</a>
            {:else}
              <span class="cinema" translate="no">{c.cinema}</span>
            {/if}
            {#each c.days as [d, times] (d)}
              <span class="day">{i18n.t.showtimes.day(d)} {times.join(' · ')}</span>
            {/each}
          </li>
        {/each}
      </ul>
    </details>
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
      <li><a href="/recommendations">{i18n.t.nav.recommendations}</a></li>
      <li><a href="/similar">{i18n.t.nav.similar}</a></li>
      <li><a href="/dice">{i18n.t.nav.dice}</a></li>
    </ul>
  {:else}
    {@const billboard = bill.billboard}
    {@const cities = citiesOf(billboard.cinemas)}
    {@const here = pickedCity(cities)}
    {@const zones = zonesOf(billboard.cinemas, here)}
    {@const pick = { city: here, zone: zone !== null && zones.includes(zone) ? zone : null }}
    {@const onShow = (f: FilmOnTheBill) => {
      const placed = filmIn(f, billboard.cinemas, pick);
      return placed && filmFrom(placed, now, day);
    }}
    {@const shown = (films: FilmOnTheBill[]) => films.flatMap((f) => onShow(f) ?? [])}
    {@const days = daysOf(billboard.films, now)}

    {#if days.length > 0}
      <div class="days" role="group" aria-label={i18n.t.showtimes.dayLabel}>
        <button type="button" aria-pressed={day === null} onclick={() => (day = null)}
          >{i18n.t.showtimes.anyDay}</button
        >
        {#each days as d (d)}
          <button type="button" aria-pressed={day === d} onclick={() => (day = d)}>{dayName(d)}</button>
        {/each}
      </div>
    {/if}
    <div class="place" data-testid="place">
      <label>
        {i18n.t.showtimes.city}
        <select
          value={here}
          onchange={(e) => {
            city = e.currentTarget.value;
            zone = null;
          }}
        >
          {#each cities as c (c)}<option value={c} translate="no">{c}</option>{/each}
        </select>
      </label>
      {#if zones.length > 1}
        <label>
          {i18n.t.showtimes.zone}
          <select
            value={pick.zone ?? ''}
            onchange={(e) => {
              const picked = e.currentTarget.value;
              zone = zones.find((z) => z === picked) ?? null;
            }}
          >
            <option value="">{i18n.t.showtimes.wholeCity}</option>
            {#each zones as z (z)}<option value={z}>{i18n.t.showtimes.zones[z]}</option>{/each}
          </select>
        </label>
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
      {@const ranked = order.ordered.ranked.flatMap((r) => {
        const f = onShow(r.film);
        return f ? [{ ...r, film: f }] : [];
      })}
      {@const rest = shown(order.ordered.rest)}
      {#if ranked.length > 0}
        <h2>{i18n.t.showtimes.orderedHeading}</h2>
        <p>{i18n.t.showtimes.ordered}</p>
        <ol class="wall" data-testid="showtimes-ranked">
          {#each ranked as r (r.recommendation.film.id)}{@render film(r.film, r.recommendation)}{/each}
        </ol>
      {/if}
      {#if rest.length > 0}
        <h2>{i18n.t.showtimes.alsoOnHeading}</h2>
        <p>{i18n.t.showtimes.alsoOn}</p>
        <ul class="wall" data-testid="showtimes-rest">
          {#each rest as f (f.catalog?.id ?? `${f.title}|${f.year}`)}{@render film(f, null)}{/each}
        </ul>
      {/if}
    {:else}
      {#if !session.history}
        <p>{i18n.t.showtimes.needExport} <a href="/import">{i18n.t.nav.import}</a></p>
      {:else if order?.status === 'working'}
        <p role="status">{i18n.t.showtimes.ordering}</p>
      {:else if order?.status === 'unavailable'}
        <p role="status">{i18n.t.showtimes.orderUnavailable}</p>
      {/if}
      <ul class="wall" data-testid="showtimes">
        {#each shown(billboard.films) as f (f.catalog?.id ?? `${f.title}|${f.year}`)}{@render film(f, null)}{/each}
      </ul>
    {/if}

    <p class="credit">
      {i18n.t.showtimes.creditBefore}{#each billboard.credits as c, i}{i18n.t.showtimes.creditSeparator(
          i,
          billboard.credits.length,
        )}<a href={c.url} rel="noopener">{c.name}</a
        >{/each}{i18n.t.showtimes.creditAfter(when(billboard.updated))}
    </p>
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
  .place label {
    flex: 1 1 140px;
    max-width: 210px;
    margin: 0;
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
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 0;
  }

  .poster {
    position: relative;
    aspect-ratio: 2 / 3;
    border: 6px solid #fff;
    border-radius: 8px;
    background: var(--shadow);
    box-shadow: 7px 8px 0 var(--shadow);
    rotate: -1.5deg;
  }
  .film:nth-child(even) .poster {
    rotate: 1.5deg;
  }
  .poster img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  /* A film with no poster has its title on a plain card of the house colours. */
  .poster.titled {
    display: flex;
    align-items: flex-end;
    padding: 12px;
    background: var(--accent);
    color: var(--ink);
    font: 400 clamp(18px, 2.4vw, 24px) / 1.1 var(--display);
    overflow-wrap: anywhere;
  }
  .poster.titled > [translate] {
    max-height: 100%;
    overflow: hidden;
  }
  .film:nth-child(even) .poster.titled {
    background: var(--highlight);
  }

  .prediction {
    position: absolute;
    top: -18px;
    right: -12px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 3px;
    padding: 7px 11px 6px;
    border-radius: 10px;
    background: var(--highlight);
    color: var(--ink);
    box-shadow: 3px 3px 0 var(--shadow);
    font: 400 12px / 1 var(--text);
    rotate: 4deg;
  }
  .estimate {
    font: 400 24px / 1 var(--display);
  }
  .unseen {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .title {
    display: block;
    min-height: 42px;
    margin: 18px 0 10px;
    font: 400 18px / 1.15 var(--display);
    overflow-wrap: anywhere;
  }

  .stub {
    margin-top: auto;
    padding: 12px;
    border-radius: 8px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 4px 4px 0 var(--shadow);
  }
  .stub summary {
    display: flex;
    flex-direction: column;
    gap: 4px;
    list-style: none;
    cursor: pointer;
  }
  .stub summary::-webkit-details-marker {
    display: none;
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

  /* Opened, a film takes the whole row: its poster on the left and every cinema beside it. */
  .film:has(details[open]) {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: minmax(96px, 200px) minmax(0, 1fr);
    grid-template-rows: auto 1fr;
    column-gap: 28px;
    align-items: start;
  }
  .film:has(details[open]) .poster {
    grid-row: 1 / 3;
  }
  .film:has(details[open]) .title {
    min-height: 0;
    margin-top: 0;
  }
  .film:has(details[open]) .stub {
    margin-top: 0;
  }
  .film:has(details[open]) .where {
    min-height: 0;
  }
  /* On a phone the screenings go under the poster, with the whole width for them. */
  @media (max-width: 640px) {
    .film:has(details[open]) {
      grid-template-columns: 96px minmax(0, 1fr);
      grid-template-rows: auto auto;
      gap: 22px 20px;
    }
    .film:has(details[open]) .poster {
      grid-row: 1;
    }
    /* Too small for the title, which is right beside it. */
    .film:has(details[open]) .poster.titled > [translate] {
      display: none;
    }
    .film:has(details[open]) .title {
      align-self: end;
      margin-bottom: 0;
      font-size: 24px;
    }
    .film:has(details[open]) .stub {
      grid-column: 1 / -1;
    }
  }
  .screenings {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(220px, 100%), 1fr));
    gap: 16px 24px;
    margin: 16px 0 0;
    padding-left: 0;
    list-style: none;
  }
  .screenings li {
    padding: 0;
  }
  .cinema {
    display: block;
    font-weight: 500;
  }
  .day {
    display: block;
    font-size: 14px;
  }

  .credit {
    margin-top: 56px;
    font-size: 13px;
  }
</style>
