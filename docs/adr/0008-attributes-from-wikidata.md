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
- Composer is the weakest attribute: 81% on the 25,332 most linked films. The model has to
  work when it is missing.
- Around 4% of watched films and 11% of a watchlist have no match by title and year. They are
  spread over every decade.
- The catalog has to be rebuilt from time to time to pick up new films.
- Wikidata needs no attribution, being CC0. TMDB posters still need the TMDB notice and logo.

## How it is verified

`grep -rn "themoviedb\|tmdb" src/domain src/ports` is empty. The catalog build script lists
`en` and `mul` in its label filter.

## Not measured

How many of the matched films of that export have each attribute. The completeness table is
by popularity tier, not by that export.
