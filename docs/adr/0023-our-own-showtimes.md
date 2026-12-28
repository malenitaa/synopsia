# ADR-0023 · Our own showtimes: synopsia reads the cinema chains itself

**Date:** 2026-12-07 · **Status:** accepted · **Author:** malenitaa

## Context

The showtimes page reads one aggregator, Sitedigo (ADR-0021), which has not answered yet. The
aim is not to depend on a third party: read the cinemas ourselves, in a scheduled job outside the
request path, and serve one file of our own. The rules are the ones ADR-0018 set for Letterboxd:
requests say who they are, they are few, robots.txt and terms are read first, and a cinema that
answers with a challenge or a block is left out or asked, never worked around.

## The spike

On 2026-12-07 each source got a handful of requests with a synopsia user agent and no cookies,
browser headers or retries. The terms pages were searched for clauses on robots, scraping,
automated access, extraction or reuse; none was found.

| Source              | Cinemas in Buenos Aires                                                                     | Where the showtimes come from                                                                                                          | robots.txt                                                               | Terms                       | Identified request                                  | Verdict                                    |
| ------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | --------------------------- | --------------------------------------------------- | ------------------------------------------ |
| Atlas               | 7: Alcorta, Caballito, Flores, Liniers, Patio Bullrich (CABA), Nordelta, González Catán     | `www.atlascines.com/cines/horarios.json`: every complex, day and time in one file, updated every 10 minutes for today and hourly after | allows all but the cart, and names the file for aggregators and apps     | no terms page               | 200, JSON                                           | **in**: 1 request per run                  |
| Cinemark Hoyts      | 17 of its 24: 7 in CABA (Hoyts Abasto and DOT among them), 10 in the province               | the API its own site calls, `bff.cinemark.com.ar/api/cinema/`: `theaters`, `movies` and `showtimes?theater=`                           | the site allows all; the API host has none                               | promotion rules only        | 200, JSON                                           | **in**: 19 requests per run                |
| Multiplex           | 4: Belgrano, Lavalle (CABA), Canning, Pilar                                                 | `multiplex.com.ar/Cartelera/HorariosPorComplejo`, which its home page calls                                                            | allows all but cart, account, payment and `/api/`, which it is not under | nothing on reading the site | 200, JSON                                           | in, later: about 30 requests               |
| Showcase            | Belgrano (Norte, Haedo and Quilmes listed with no films)                                    | the home page lists the films; the times come from `api.voyalcine.net`, the ticket seller its site calls                               | none on either host                                                      | a privacy page only         | 200, HTML and JSON                                  | in, later: about 15 requests               |
| Cinépolis           | Recoleta, Houssay                                                                           | not reached                                                                                                                            | allows all but AI crawlers                                               | not reached                 | **403 with a Cloudflare challenge**, robots.txt too | **out**: we write to ask                   |
| Independent circuit | about 20 rooms: Gaumont, Cosmos, Lorca, Pixel, Cacodelphia, Lugones, MALBA, Lúcida and more | each its own site; six show the times in plain HTML                                                                                    | none forbids the pages with times                                        | not read yet                | 200 for all that answered                           | later, one adapter each, the busiest first |

## Recognizing the films

The chains name a film only by its Spanish title, with the date it opens, while the catalog had
its English and original titles: Atlas's 25 films found 1 catalog film and Cinemark's 32 found 2.
Two ways to find the rest were measured on the 106 films Sitedigo lists with a Spanish title and
an English or original one that finds a single catalog film, which says which film is right:

| How the Spanish title is looked up                     | Right | Wrong | Not found |
| ------------------------------------------------------ | ----- | ----- | --------- |
| the catalog as it was                                  | 43    | 0     | 63        |
| the catalog with Wikidata's Spanish label and aliases  | 76    | 0     | 30        |
| TMDB, searched in Argentine Spanish, by its id         | 87    | 2     | 17        |
| TMDB only with a year                                  | 87    | 0     | 19        |
| Wikidata's Spanish titles first, then TMDB with a year | 99    | 0     | 7         |

Wikidata usually has the title a film had in Spain; TMDB has the one it opened with here. The two
wrong ones TMDB gave were bare titles with no year, "La casa" and "Perfume". So both are used,
in that order, and TMDB only with a year.

## Decision

- One adapter per chain, Atlas and Cinemark Hoyts first, each tested with synthetic answers.
- A scheduled workflow, not a visitor, runs `npm run showtimes` four times a day. It reads each
  chain once, a second apart, with a user agent that names synopsia and where to reach us, and
  no retry: a refusal, a challenge or anything that is not JSON leaves that chain out of the run
  and named on the page as missing. A chain that answers with rows of which none can be
  read counts as not read either. If the file comes out with no films, nothing is published and
  the last one stays.
- The file keeps eight days, and each film is recognized once in the job: by its Spanish title in
  `catalog/spanish-titles.json.gz`, which `npm run catalog` writes from Wikidata, and if that
  fails by the first TMDB result released within a year of it, whose TMDB id the catalog knows.
  Only that id is kept; nothing TMDB says about a film reaches the model.
- The Spanish titles live apart from the catalog: added to it, they made 18 of its films no
  longer found by their own English title and year, "Atomic Blonde" among them, which an export
  would then miss.
- The workflow publishes the file as the asset of a release named `showtimes`, which does not
  deploy the site. The server reads it when `SHOWTIMES_SOURCE` is `own`, and Sitedigo otherwise,
  kept for half an hour as before.
- The page credits each chain read with a link to its site, and each cinema links to its own page
  for the film. A link to anywhere but the site of one of the chains is dropped, and a chain is
  credited with the address known here, not the one in the file.
- Sitedigo stays the source until the workflow has run on `main`; then `SHOWTIMES_SOURCE` is set
  to `own` and ADR-0021 is superseded.

## Consequences

- With Sitedigo off, the page loses Cinépolis, Multiplex, Showcase and the independent rooms
  until each has its adapter or its answer. That is the cost of not depending on an aggregator,
  and the page names the chains it credits.
- About half the films on are recognized (16 of 31 on the day of the spike), the ones with most
  screenings among them; some are not in the catalog at all, such as "Avengers: Doomsday".
- An API a site calls for itself can change without notice: each adapter fails closed, and the
  page shows what the other chain still gives.
- The workflow needs the TMDB token as a repository secret; without it, the job recognizes only
  by the Spanish titles.
