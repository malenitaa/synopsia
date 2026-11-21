# ADR-0013 · The MovieLens aggregates ship in the repository, in a folder under their own license

**Date:** 2026-11-21 · **Status:** accepted · **Author:** malenitaa

## Context

The compatibility, the recommendations and the similar films need two files built from
MovieLens 32M: the reference population and the table of similar films. They were written to
the git-ignored `data/` folder, so on Vercel (ADR-0012) they were not there and those three
tools said they were not available.

ADR-0009 already settled the license: the aggregates are "transformations" of the dataset and
may be redistributed "so long as it is distributed under these same license conditions", for
no commercial purpose and with the citation. The server already sends them to every browser
that asks. What was open is where the files live so a host can build the app with them.

## Decision

**The two files are committed, compressed, in a folder of their own, `movielens/`, next to a
notice with the license conditions copied from the README of the dataset.**

- `movielens/reference.json.gz`, `movielens/similar.json.gz` and `movielens/NOTICE.md`, and
  nothing else: the public tree check allows only those three.
- That folder is not under MIT. The README and the notice say so.
- `npm run population` and `npm run similar` rewrite them, byte for byte the same for the
  same dataset.
- The names of people, genres and countries come from Wikidata (CC0) and go next to the
  catalog, in `catalog/labels.json.gz`.
- The server reads all of them as assets of the build, like the catalog. `POPULATION_FILE`,
  `SIMILAR_FILE` and `LABELS_FILE` point to other files on disk, as the tests do.
- The dataset itself is still never in the repository, and neither is the validation report.

## Alternatives considered

| Alternative                                   | Why not                                                                         |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| Building the files on each deploy             | It needs the dataset on the build machine and 45 minutes                        |
| A blob store outside the repository           | One more service and one more secret, for 1.5 MB that change a few times a year |
| A second repository only for the data         | Two things to keep in step; the notice next to the files does the same job      |
| Keeping them out and leaving the tools broken | The tools are the point of the site                                             |

## Consequences

- **The repository now holds data under two licenses besides MIT:** CC0 in `catalog/` and the
  MovieLens conditions in `movielens/`. If the repository becomes public, that folder is
  redistributed with its notice, which the license allows.
- **afinidad has to stay non-commercial** while it ships them: no ads and no revenue.
- **The files are public as static assets of the site,** like the catalog. They hold
  aggregates only: no person and no single rating, and films with fewer than 20 ratings are
  left out.
- **The repository grows by about 1.5 MB each time they are rebuilt.**

## How it is verified

`test/adapters/shipped-data.test.ts`: the files are there and complete, the folder holds
nothing else, and the notice carries the license conditions and the citation. A Vercel
preview answers 200 on `/api/population`.
