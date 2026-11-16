# ADR-0010 · afinidad does not recreate paid Letterboxd features

**Date:** 2026-11-16 · **Status:** accepted · **Author:** malenitaa

## Context

Clause 6.4 of Letterboxd's terms of use (last updated October 2026) says: "You must not
recreate or reproduce platform features that are exclusively included with our paid accounts,
either through our API or another means." Clause 6.9 says: "You must not access or use the
Service to build or operate a competing business." The terms define neither "competing" nor
"commercial".

The paid features, read on 2026-11-16 from Letterboxd's page about its subscriptions, include:

- **Pro:** "personalized stats pages (for each diary year and for all-time) or for any list";
  favorite streaming services with a filter by what is available; notifications when films in
  the watchlist arrive on those services; a filter by lists of owned films; "See your friends'
  average rating for each title alongside the community score".
- **Patron:** "the list of all-time films you've rated higher (and lower) than the community
  average"; "your most watched Themes and Nanogenres"; "the highest-rated films for each year
  based on the members you follow".

The taste profile of afinidad (preference by director, cast, decade, genre, country and
composer) resembles the stats pages if it is shown on its own.

## Decision

**afinidad builds tools between people and for choosing what to watch. It does not build
personal statistics.**

- No standalone "your stats" page and no "your year in film".
- The taste profile is shown only inside a comparison between people, as model preferences
  with their interval, never as most-watched counts.
- No "you versus the community average" lists. Recommendations are not presented that way.
- No filter by streaming service and no availability notifications.
- Every page says that afinidad is not affiliated with Letterboxd.
- afinidad stays non-commercial.

The tools that stay are not on that page as paid features: the dice on the watchlist, the
group pick from watchlists, the comparison between two people, similar films, the map and
finding similar people.

## Alternatives considered

| Alternative                                               | Why not                                                                       |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| A personal stats page, since the data is the person's own | Clause 6.4 covers recreating paid features "through our API or another means" |
| Dropping the taste profile                                | The model needs it; showing it inside a comparison is not a stats page        |

## Consequences

- A person cannot open afinidad just to look at their own numbers.
- Clause 6.9 is read as not applying: afinidad does not access the Service, each person brings
  their own export, which clause 6.8 allows, and it is not a business while it is
  non-commercial. That is a reading, not a ruling.
- Telling Letterboxd about the project by email is optional and pending.

## How it is verified

No route under `src/routes/` shows a person's history on its own as counts or rankings by
director, cast, genre, country or year. The layout shows the "not affiliated" notice on every
page.

## Not checked

The exact contents of the Pro stats pages: the page does not list them and they sit behind a
paid account.
