# ADR-0021 · The Buenos Aires showtimes come from the file Sitedigo publishes

**Date:** 2026-12-07 · **Status:** accepted, pending Sitedigo's reply · **Author:** malenitaa

## Context

Stage 4 of the spec shows the films on in Buenos Aires cinemas, with where and when, in the
order the model predicts a person would like them (AC-37). It needs a source with the film,
cinema, day and time of each screening, with permission or with terms that allow reading it.

The spike looked at two options: Sitedigo, which gathers the listings of the city's cinemas, and
reading a few cinemas ourselves.

What the spike found, on 2026-12-07:

- **Sitedigo publishes its whole billboard as one public file,** `sitedigo.com/data/cartelera.json`,
  the one its own page reads. About 2 MB for a month: 4,339 screenings in 39 cinemas, from the
  independent circuit (Lugones, MALBA, Cosmos, Gaumont, Lorca and others) to the chains. Each
  row has the cinema, day, time, the title in Spanish, English and its original language, and
  the year. It also says, per cinema, when its listing could not be read.
- **It answers a plain server request.** Asked with a `User-Agent` that says who we are, it
  answers 200 with the file, from Cloudflare's cache, with no challenge.
- **Its robots.txt allows every path to every agent,** and blocks only AI training crawlers.
  Its content signal says `search=yes, ai-train=no`. synopsia does not train any model on it.
- **It has no terms of use page.** It asks for suggestions and reports at
  contacto@sitedigo.com.
- **Reading the cinemas ourselves is a lot more for less.** Each cinema publishes its listing
  in its own shape, and some refuse non-browser readers: Sitedigo itself reports two museum
  listings answering 403, and Cinépolis answered our plain request with 403. That is the work
  Sitedigo already does, and keeps up.

## Decision

**synopsia reads the file Sitedigo publishes, server side, and shows the next seven days of it
on `/showtimes`, with credit and a link to Sitedigo.**

- The server reads the file at most once every half hour (`src/composition.server.ts`), and
  the host's cache keeps the answer for half an hour more: Sitedigo is read a few times an
  hour, not once per visitor. A failed read is not retried within a request, and the server waits
  five minutes before asking again, showing the last file it read if it has one. An answer that
  is not the showtimes counts as a failed read.
- The read says who it is and why in its `User-Agent`, and does nothing to get around a block:
  no proxies, no fake browser, no retries. If Sitedigo refuses, the page says the showtimes
  cannot be read right now and offers the tools that pick among single films.
- Only what the page needs travels to the browser: title, year, cinema, day and time, and the
  catalog film each title was recognized as. Films are recognized by title and year, as in an
  export; the model uses the Wikidata attributes of the catalog, never Sitedigo's.
- The page says the showtimes were gathered by Sitedigo and when, links to it, and tells the
  person to check the time with the cinema.
- The request for the showtimes carries nothing about the person. The order for their taste is
  worked out in the browser, as the recommendations are.

The issue asked to write to Sitedigo before reading its site. No reply is on record yet.
This decision is taken with that in view: nothing on Sitedigo's side forbids the read, and it is
light. **If Sitedigo answers no, or asks for something else, this ADR is replaced and the page is
taken down or changed.**

## Alternatives considered

| Alternative                               | Why not                                                                           |
| ----------------------------------------- | --------------------------------------------------------------------------------- |
| Read a few cinemas ourselves              | Each one has its own shape and some refuse servers; Sitedigo already gathers them |
| Read Sitedigo's page instead of its file  | The page is built from the same file in the browser; the file is lighter on both  |
| Wait for Sitedigo's reply before building | The owner chose to build it now and act on the reply when it comes                |
| IMDb's showtimes pages                    | Fewer independent cinemas, and IMDb's terms forbid reading it with robots         |

## Consequences

- **The page depends on one volunteer source.** If Sitedigo goes down or changes the shape of
  its file, the page says the showtimes cannot be read, and the rest of the site works the same.
- **About half the films are recognized in the catalog** (80 of 153 in the week the spike read),
  mostly the older and better known ones. The rest, and the films the person already watched,
  are listed after the ranked ones, with no prediction.
- **The reading is server side,** so a block lands on the host's address; the preview
  deployment of the pull request is where the read from the host is checked.
- The group choice of stage 4 (AC-36, AC-38) can use the same billboard.

## How it is verified

`test/criteria/ac-37-showtimes.test.ts` reads a synthetic file shaped like Sitedigo's through a
fake fetch, checks that each screening has film, cinema, day and time, and that every kind of
failure (no answer, a challenge page, not JSON, another shape) ends in the page's error.
`test/adapters/sitedigo.test.ts` covers the honest `User-Agent`, one request without retry, the
size cap, the seven days, odd rows, recognition by any title and the cinemas Sitedigo could not
read. `test/domain/showtimes.test.ts` covers the order by prediction, with its interval.
`e2e/ac-37-showtimes.spec.ts` runs the page on a phone. The read from the real Sitedigo was
checked by hand on 2026-12-07: 153 films, 1,397 screenings in the next seven days, an answer of
130 KB.
