# ADR-0008 · The model's attributes come from Wikidata

**Date:** 2026-11-16 · **Status:** accepted · **Author:** malenitaa

## Context

The taste profile learns preferences by director, cast, decade, genre, country and composer,
so every film needs those attributes. The first plan took them from the TMDB API.

The TMDB API terms of use (read on 2026-11-15) list as a restriction using the API or its
content "in connection with, including for training, a machine learning (ML) or artificial
intelligence (AI) based Application", and count "Training or validating a machine learning or
artificial intelligence system" as commercial use. A model that learns from TMDB attributes
falls under that.

Wikidata is CC0. Measured on 2026-11-16 with its public query service, on films by number of
sitelinks:

| Films                    | Director | Cast  | Country | Composer | Genre  |
| ------------------------ | -------- | ----- | ------- | -------- | ------ |
| 1,910 with 40+ sitelinks | 100.0%   | 98.9% | 100.0%  | 97.5%    | 100.0% |
| 9,036 with 20+           | 99.9%    | 98.6% | 100.0%  | 92.0%    | 99.9%  |
| 25,332 with 10+          | 99.8%    | 96.9% | 100.0%  | 81.0%    | 99.5%  |

More than 99.7% of those films also carry their IMDb id and their TMDB id.

A list of about 81,000 Wikidata films (title, original title and year) was matched locally
against a real Letterboxd export by normalized title and year: 95.2% of the watched films and
86.5% of the watchlist matched. No title from the export left the machine.

## Decision

**The attributes that feed the model come from Wikidata, built offline into a catalog file.
TMDB is used only to show posters, with its attribution, and never feeds the model.**

- The catalog is built by a script, not at run time: films with their title, original title,
  year, attributes and ids (IMDb `P345`, TMDB `P4947`).
- A Letterboxd export is matched to the catalog by normalized title and year. An IMDb export
  is matched by its `tt` id.
- The catalog query takes `en` and `mul` labels. Since 2024 Wikidata stores many titles as a
  `mul` (multilingual) label: asking only for `en` drops 623 of the 1,910 most linked films,
  and coverage on the same export falls from 95% to 68%.
- A film without a match is shown to the person as unmatched. It is never dropped silently.
- The catalog is a build artifact, not a versioned file: `npm run catalog` writes it to
  `data/catalog/`, which git ignores. Built on 2026-11-16 it has 80,486 films and weighs 25 MB,
  7 MB gzipped.
- The app reaches it through the server, which loads it at start and answers lookups by title
  and year or by IMDb id. A lookup never carries ratings. Shipping the whole catalog to the
  browser would cost 7 MB on every visit.

This replaces TMDB as the metadata source named in ADR-0001, ADR-0002 and ADR-0003.

## Alternatives considered

| Alternative                              | Why not                                                                                   |
| ---------------------------------------- | ----------------------------------------------------------------------------------------- |
| TMDB for everything                      | Its terms restrict use in a machine learning application                                  |
| Asking TMDB for permission in writing    | The product would depend on an answer that may not come, and on a license that can change |
| Looking films up in Wikidata at run time | It would send a person's film titles to a third party on every import                     |

## Consequences

- With the catalog built ahead of time, a person's titles do not have to be sent to a third
  party to find their attributes.
- Composer is the weakest attribute: 58% of the whole catalog has one. On the films of a real
  export that matched, 92% of the watched ones and 89% of the watchlist do; director and
  country are at 100%, genre above 99% and cast above 95%. The model has to work when an
  attribute is missing.
- Around 5% of watched films and 13% of a watchlist have no match by title and year. They are
  spread over every decade.
- Under 1% of the films of that export match more than one catalog film with the same title
  and year. The lookup has to say so instead of picking one silently.
- The catalog has to be rebuilt from time to time to pick up new films.
- A rebuild can also lose films: Wikidata changes between two builds, and some edits are mistakes.
  `npm run catalog` lists the films the catalog it replaces recognized by their title and year and
  the new one does not. It does not refuse to write, because some of those changes are right: a
  person reads the list before committing. What is wrong in Wikidata is kept right by hand, with
  its reason, in `src/adapters/wikidata/corrections.ts`.
- Wikidata needs no attribution, being CC0. TMDB posters still need the TMDB notice and logo.

## How it is verified

No file under `src/domain/` or `src/ports/` reads TMDB data: the catalog carries the TMDB id
only so that a poster can be shown. `test/adapters/wikidata-catalog.test.ts` checks, against a
recorded answer, that films with only a `mul` label are kept.
