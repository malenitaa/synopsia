# ADR-0024 · The catalog lookup also carries the id IMDb gives a film

**Date:** 2026-12-07 · **Status:** accepted · **Author:** malenitaa

## Context

A film from an export is found in the catalog by its title and year. An IMDb export names films
by the title IMDb shows, which often differs from the catalog's, and sometimes by another year,
so films a person rated were left out of their taste. The same export carries the id IMDb gives
each film, and the catalog knows that id for most films.

The catalog lookup runs on the server, and until now it accepted a title and a year and nothing
else: that was a written guarantee.

## Decision

The lookup may also carry the IMDb id of a film, and the catalog tries that id first.

- The id names a film, not a person: it says no more about whoever asks than the title and the
  year already did. Ratings, likes, dates and usernames still never leave the browser.
- The server accepts only the shape of a film id, and rejects anything else in that field.
- An id the catalog does not know falls back to title and year. Two catalog films with the same
  id are set aside as ambiguous, never guessed.

## Alternatives

| Option                                   | Why not                                                                |
| ---------------------------------------- | ---------------------------------------------------------------------- |
| Keep title and year only                 | Films under another title stay out, and the comparison loses them      |
| Ship the id table to the browser         | The whole catalog would have to be downloaded to look up a few hundred |
| Send the id alone, without title or year | A film the catalog has without an id would no longer be found          |

## Consequences

- The guarantee in `SECURITY.md` and the README now reads "titles, years and the id IMDb gives a
  film".
- The host's request logs do not hold request bodies, so the ids are not logged, like the titles.
