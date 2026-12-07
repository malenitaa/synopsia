<script lang="ts">
  // The Buenos Aires showtimes of the week. With an export, in the order of the person's taste.
  import type { Billboard, FilmOnTheBill, OrderedBill } from '#domain/showtimes.ts';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';
  import Seo from '#ui/Seo.svelte';
  import { session } from '#ui/session.svelte.ts';
  import { orderTheBillFor, showtimesOfTheWeek } from '../../composition.ts';

  const i18n = useI18n();

  let bill = $state<
    { status: 'loading' } | { status: 'done'; billboard: Billboard } | { status: 'unavailable' }
  >({ status: 'loading' });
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

  const when = (updated: string) =>
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(updated)
      ? `${i18n.t.showtimes.day(updated.slice(0, 10))}, ${updated.slice(11, 16)}`
      : updated;
</script>

<Seo title={i18n.t.showtimes.pageTitle} description={i18n.t.showtimes.metaDescription} />

{#snippet film(f: FilmOnTheBill, prediction: string | null)}
  {@const cinemas = byCinema(f)}
  <li class="film">
    <strong translate="no">{f.title}{f.year === null ? '' : ` (${f.year})`}</strong>
    {#if prediction}<span class="prediction">{prediction}</span>{/if}
    <details>
      <summary>{i18n.t.showtimes.screenings(f.screenings.length, cinemas.length)}</summary>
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
    <li><a href="/recommendations">{i18n.t.nav.recommendations}</a></li>
    <li><a href="/similar">{i18n.t.nav.similar}</a></li>
    <li><a href="/dice">{i18n.t.nav.dice}</a></li>
  </ul>
{:else}
  {@const billboard = bill.billboard}
  <p class="credit">
    {i18n.t.showtimes.creditBefore}{#each billboard.credits as c, i (c.url)}{i18n.t.showtimes.creditSeparator(
        i,
        billboard.credits.length,
      )}<a href={c.url} rel="noopener">{c.name}</a
      >{/each}{i18n.t.showtimes.creditAfter(when(billboard.updated))}
  </p>
  {#if billboard.missing.length > 0}
    <p>{i18n.t.showtimes.missing(...billboard.missing)}</p>
  {/if}

  {#if billboard.films.length === 0}
    <p>{i18n.t.showtimes.nothingOn}</p>
  {:else if order?.status === 'done'}
    <p>{i18n.t.showtimes.ordered}</p>
    <ol data-testid="showtimes-ranked">
      {#each order.ordered.ranked as r (r.film)}
        {@const stars = r.recommendation.stars}
        {@render film(
          r.film,
          stars && i18n.t.recommendations.predicted(stars.estimate, stars.interval.low, stars.interval.high),
        )}
      {/each}
    </ol>
    {#if order.ordered.rest.length > 0}
      <h2>{i18n.t.showtimes.alsoOnHeading}</h2>
      <p>{i18n.t.showtimes.alsoOn}</p>
      <ul data-testid="showtimes-rest">
        {#each order.ordered.rest as f (f)}{@render film(f, null)}{/each}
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
    <ul data-testid="showtimes">
      {#each billboard.films as f (f)}{@render film(f, null)}{/each}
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
    margin-block: 1rem;
    overflow-wrap: anywhere;
  }
  .prediction {
    display: block;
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
