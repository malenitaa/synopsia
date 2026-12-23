<script lang="ts">
  // Every screening of one film, over the wall so the wall stays where it was: a day at a time,
  // a row per cinema, and the time picked as a ticket with the way to the cinema's own page.
  import type { Recommendation } from '#domain/recommendations.ts';
  import {
    type Clock,
    daysOf,
    type FilmOnTheBill,
    partOf,
    type Place,
    type Screening,
    titleIn,
  } from '#domain/showtimes.ts';
  import BillPoster from '#ui/BillPoster.svelte';
  import { useI18n } from '#ui/i18n/i18n.svelte.ts';

  let {
    film,
    stars,
    cinemas,
    now,
    day,
    onclose,
  }: {
    /** With the screenings still to come in the place picked, of every day. */
    film: FilmOnTheBill;
    stars: Recommendation['stars'];
    cinemas: Readonly<Record<string, Place>>;
    now: Clock;
    /** The day picked on the wall, to open on it; null for the first with a screening. */
    day: string | null;
    onclose: () => void;
  } = $props();

  const i18n = useI18n();
  let opened = $state<string | null>(null);
  let chosen = $state.raw<Screening | null>(null);

  const days = $derived(daysOf([film], now));
  // A day or a time picked goes away when its screening starts.
  const shownDay = $derived([opened, day].find((d) => d !== null && days.includes(d)) ?? days[0]);
  const picked = $derived(film.screenings.find((s) => s === chosen) ?? null);
  const rows = $derived.by(() => {
    const byCinema = new Map<string, Screening[]>();
    for (const s of film.screenings) {
      if (s.day !== shownDay) continue;
      const row = byCinema.get(s.cinema);
      if (row) row.push(s);
      else byCinema.set(s.cinema, [s]);
    }
    return [...byCinema].map(([cinema, screenings]) => {
      const place = Object.hasOwn(cinemas, cinema) ? cinemas[cinema] : undefined;
      return { cinema, area: place?.area, part: place && partOf(place), screenings };
    });
  });

  const dayName = (d: string) => (d === now.day ? i18n.t.showtimes.today : i18n.t.showtimes.day(d));

  function open(node: HTMLDialogElement) {
    node.showModal();
  }
</script>

<dialog use:open {onclose} closedby="any" aria-labelledby="screenings-of">
  <button type="button" class="close" onclick={(e) => e.currentTarget.closest('dialog')?.close()}
    >{i18n.t.showtimes.close}</button
  >
  <div class="body">
    <div class="film">
      <BillPoster {film} {stars} />
      <h2 id="screenings-of" translate="no">{titleIn(film, i18n.locale)}{film.year === null ? '' : ` (${film.year})`}</h2>
    </div>
    <div class="pick">
      <h3>{i18n.t.showtimes.pickScreening}</h3>
      <div class="days" role="group" aria-label={i18n.t.showtimes.dayLabel}>
        {#each days as d (d)}
          <button
            type="button"
            aria-pressed={d === shownDay}
            onclick={() => {
              opened = d;
              chosen = null;
            }}>{dayName(d)}</button
          >
        {/each}
      </div>
      <ul class="cinemas">
        {#each rows as row (row.cinema)}
          <li>
            <div class="cinema">
              <strong translate="no">{row.cinema}</strong>
              {#if row.area}<span translate="no">{row.area}</span>
              {:else if row.part}<span>{i18n.t.showtimes.parts[row.part]}</span>{/if}
            </div>
            <div class="times">
              {#each row.screenings as s (s.time)}
                <button type="button" aria-pressed={picked === s} onclick={() => (chosen = s)}>{s.time}</button>
              {/each}
            </div>
          </li>
        {/each}
      </ul>
      <div class="ticket-place" aria-live="polite">
        {#if picked}
          <div class="ticket">
            <p>
              <span class="kicker">{i18n.t.showtimes.ticket}</span>
              <span class="when">{dayName(picked.day)}, {picked.time}</span>
              <strong translate="no">{picked.cinema}</strong>
            </p>
            {#if picked.link}
              <a href={picked.link} target="_blank" rel="noopener">{i18n.t.showtimes.buy}</a>
            {/if}
          </div>
        {/if}
      </div>
    </div>
  </div>
</dialog>

<style>
  /* The wall behind does not scroll while a film is open. */
  :global(html:has(dialog[open])) {
    overflow: hidden;
  }

  dialog {
    width: min(1080px, 100% - 32px);
    max-width: none;
    max-height: calc(100dvh - 32px);
    padding: 0;
    overflow: auto;
    overscroll-behavior: contain;
    border: 4px solid var(--paper);
    border-radius: 14px;
    background: var(--bg);
    color: var(--fg);
  }
  dialog::backdrop {
    background: rgb(18 26 102 / 0.8);
  }

  .body {
    display: grid;
    grid-template-columns: 220px minmax(0, 1fr);
    gap: 44px;
    padding: 40px 36px 0;
  }
  /* In sight however far down the list is, and over the content rather than above it. */
  .close {
    position: sticky;
    top: 18px;
    z-index: 1;
    display: block;
    height: 44px;
    margin: 18px 18px -62px auto;
    padding: 0 16px;
    background: var(--paper);
    box-shadow: none;
  }
  .close:hover {
    background: var(--highlight);
  }

  .film h2 {
    margin: 26px 0 28px;
    font-size: 28px;
    line-height: 1.08;
  }

  .pick h3 {
    margin: 0 110px 20px 0;
    font-size: 28px;
  }
  .days,
  .times {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }
  .days button {
    min-height: 46px;
    padding: 0 15px;
    font-size: 14px;
    letter-spacing: 0;
    text-transform: none;
    background: var(--paper);
    box-shadow: none;
  }
  .times button {
    min-height: 46px;
    padding: 0 14px;
    font: 400 19px / 1 var(--display);
    letter-spacing: 0;
    background: var(--paper);
  }
  .days button[aria-pressed="true"],
  .days button:hover,
  .times button[aria-pressed="true"],
  .times button:hover {
    background: var(--highlight);
  }
  .days button[aria-pressed="true"] {
    box-shadow: 4px 4px 0 var(--shadow);
  }

  .cinemas {
    margin: 22px 0 0;
    padding: 0 0 28px;
    list-style: none;
  }
  .cinemas li {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
    gap: 12px 24px;
    align-items: center;
    padding: 16px 0;
    border-top: 2px solid var(--rule-ground);
  }
  .cinema strong {
    display: block;
    font-weight: 500;
    font-size: 16px;
    line-height: 1.3;
  }
  .cinema span {
    font-size: 13px;
  }

  /* The ticket stays in sight at the foot of the dialog, however long the list is. */
  .ticket-place {
    position: sticky;
    bottom: 0;
    padding-bottom: 22px;
  }
  .ticket {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px 24px;
    padding: 18px 22px;
    border-radius: 12px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: 8px 9px 0 var(--shadow);
  }
  .ticket p {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin: 0;
  }
  .ticket .kicker {
    margin: 0;
  }
  .ticket strong {
    font-weight: 500;
  }
  .when {
    font: 400 28px / 1.05 var(--display);
  }
  .ticket a {
    padding: 16px 20px;
    border-radius: 6px;
    background: var(--highlight);
    color: var(--ink);
    box-shadow: 4px 4px 0 var(--shadow);
    font-weight: 500;
    line-height: 1.2;
    text-decoration: none;
  }
  .ticket a:hover {
    background: var(--accent);
  }

  @media (max-width: 760px) {
    dialog {
      width: 100%;
      height: 100dvh;
      max-height: none;
      border: 0;
      border-radius: 0;
    }
    .body {
      grid-template-columns: minmax(0, 1fr);
      gap: 28px;
      padding: 40px 18px 0;
    }
    .film {
      display: grid;
      grid-template-columns: 104px minmax(0, 1fr);
      gap: 26px;
      align-items: end;
    }
    .film h2 {
      margin: 0;
      font-size: 22px;
    }
    .pick h3 {
      margin-right: 0;
      font-size: 24px;
    }
    .cinemas li {
      grid-template-columns: minmax(0, 1fr);
    }
    .ticket {
      padding: 14px 16px;
    }
    .ticket a {
      flex: 1 1 200px;
      text-align: center;
    }
  }
</style>
