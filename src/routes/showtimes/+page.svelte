<script lang="ts">
  // The showtimes of the week, one city at a time and maybe one of its zones. With an export, in
  // the order of the person's taste: the place only filters. The place picked stays on the page,
  // it is not stored nor sent, and no location is asked of the browser.
  import {
    type Billboard,
    citiesOf,
    type FilmOnTheBill,
    filmIn,
    type OrderedBill,
    type Zone,
    zonesOf,
  } from '#domain/showtimes.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { session } from '#ui/session.svelte.ts';
  import { orderTheBillFor, showtimesOfTheWeek } from '../../composition.ts';

  const i18n = useI18n();

  let bill = $state<
    { status: 'loading' } | { status: 'done'; billboard: Billboard } | { status: 'unavailable' }
  >({ status: 'loading' });
  let city = $state<string | null>(null);
  let zone = $state<Zone | null>(null);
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

  const when = (updated: string) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(updated)
      ? `${i18n.t.showtimes.day(updated.slice(0, 10))}, ${updated.slice(11, 16)}`
      : updated;
</script>

<Seo title={i18n.t.showtimes.pageTitle} description={i18n.t.showtimes.metaDescription} />

{#snippet film(f: FilmOnTheBill, prediction: string | null)}
  {@const cinemas = byCinema(f)}
  <li class="film">
    <details>
      <summary>
        <strong translate="no">{f.title}{f.year === null ? '' : ` (${f.year})`}</strong>
        <span class="meta"
          >{#if prediction}<span class="prediction">{prediction}</span> · {/if}{i18n.t.showtimes.screenings(
            f.screenings.length,
            cinemas.length,
          )}</span
        >
      </summary>
      <ul class="screenings">
        {#each cinemas as c (c.cinema)}
          <li>
            {#if c.link}
              <a class="cinema" translate="no" href={c.link} rel="noopener">{c.cinema}</a>
            {:else}
              <span class="cinema" translate="no">{c.cinema}</span>
            {/if}
            {#each c.days as [day, times] (day)}
              <span class="day">{i18n.t.showtimes.day(day)} {times.join(' · ')}</span>
            {/each}
          </li>
        {/each}
      </ul>
    </details>
  </li>
{/snippet}

<h1>{i18n.t.showtimes.heading}</h1>
<p>{i18n.t.showtimes.intro}</p>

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
  <p class="credit">
    {i18n.t.showtimes.creditBefore}{#each billboard.credits as c, i}{i18n.t.showtimes.creditSeparator(
        i,
        billboard.credits.length,
      )}<a href={c.url} rel="noopener">{c.name}</a
      >{/each}{i18n.t.showtimes.creditAfter(when(billboard.updated))}
  </p>
  {#if billboard.missing.length > 0}
    <p>{i18n.t.showtimes.missing(...billboard.missing)}</p>
  {/if}

  {@const cities = citiesOf(billboard.cinemas)}
  {@const here = pickedCity(cities)}
  {@const zones = zonesOf(billboard.cinemas, here)}
  {@const pick = { city: here, zone: zone !== null && zones.includes(zone) ? zone : null }}
  {@const shown = (films: FilmOnTheBill[]) =>
    films.flatMap((f) => filmIn(f, billboard.cinemas, pick) ?? [])}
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

  {#if billboard.films.length === 0}
    <p>{i18n.t.showtimes.nothingOn}</p>
  {:else if shown(billboard.films).length === 0}
    <p>{i18n.t.showtimes.nothingHere}</p>
  {:else if order?.status === 'done'}
    {@const ranked = order.ordered.ranked.flatMap((r) => {
      const f = filmIn(r.film, billboard.cinemas, pick);
      return f ? [{ ...r, film: f }] : [];
    })}
    {@const rest = shown(order.ordered.rest)}
    <p>{i18n.t.showtimes.ordered}</p>
    <ol data-testid="showtimes-ranked">
      {#each ranked as r (r.film)}
        {@const stars = r.recommendation.stars}
        {@render film(
          r.film,
          stars && i18n.t.recommendations.predicted(stars.estimate, stars.interval.low, stars.interval.high),
        )}
      {/each}
    </ol>
    {#if rest.length > 0}
      <h2>{i18n.t.showtimes.alsoOnHeading}</h2>
      <p>{i18n.t.showtimes.alsoOn}</p>
      <ul data-testid="showtimes-rest">
        {#each rest as f (f)}{@render film(f, null)}{/each}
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
    <ul data-testid="showtimes">
      {#each shown(billboard.films) as f (f)}{@render film(f, null)}{/each}
    </ul>
  {/if}
{/if}

<style>
  ol,
  ul {
    padding-left: 0;
    list-style: none;
  }
  .film {
    margin-block: 0.5rem;
    overflow-wrap: anywhere;
  }
  .meta {
    display: block;
    font-size: 0.875rem;
  }
  .place {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1rem;
    margin-block: 1rem;
  }
  .place label {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin: 0;
    }

  .screenings li {
    margin-block: 0.5rem;
  }
  .cinema {
    display: block;
    font-weight: 600;
  }
  .day {
    display: block;
  }
</style>
