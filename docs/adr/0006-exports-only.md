# ADR-0006 · Exports only: synopsia does not read Letterboxd

**Date:** 2026-11-15 · **Status:** superseded by ADR-0016 · **Author:** malenitaa

## Context

Letterboxd's terms of use, updated in October 2026, prohibit using "any robot, spider,
scraper" without authorization (clause 6.11), and the API is used only with an approved
application. Toolboxd, which read histories by username with that API, announced that it shuts
down on 2026-11-20 because the new terms make it unviable.

The original spec had a shortcut: reading the Letterboxd public profile by username (RSS and
public pages). The terms also say that each person can export their own content (6.8, "your
own Posted Content").

## Decision

**synopsia only uses what each person brings: their Letterboxd or IMDb export. It does not
read Letterboxd, neither by scraping nor through its API. To bring a group together, each
person builds a profile code in their browser and shares it.**

- The public profile criteria and the `letterboxd-public` adapter named in ADRs 0001, 0002 and
  0003 are retired. The server is still needed for the catalog (the TMDB key does not go to
  the browser).
- The profile code carries what the person chooses: only their watchlist, which is enough to
  pick as a group, or their history with ratings, which is needed to compare remotely. The
  screen shows what it carries before sharing it. It does not go through the server: whoever
  receives it opens it in their browser.

## Alternatives considered

| Alternative                                | Why not                                                                                        |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Read the public profile (RSS and pages)    | Against clause 6.11; it can be cut off at any time or bring a complaint                        |
| Request API access                         | With the new terms, the most likely answer is no; and the product would be tied to that answer |
| Temporary room on the server for the group | Stores histories even if briefly, against the principle of storing nothing                     |

## Consequences

- More friction: each person in the group has to export. The first screen explains how, in two
  steps.
- Nobody can compare another person unless that person has brought their export or their code.
- Whoever receives a code with history sees all the ratings of the person who sent it. It is
  the same information as a public Letterboxd profile, but here the person shares it with
  whoever they choose.
- Find Similar Users starts without a population: only profiles with consent.
- Still to review: clause 6.4 (not recreating features of paid accounts) and clause 6.9 (not
  operating a competing business).

## How it is verified

`grep -rn "letterboxd.com" src/` only finds links for the person to export, never network
requests.
