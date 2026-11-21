# ADR-0009 · MovieLens 32M as reference population

**Date:** 2026-11-16 · **Status:** accepted · **Author:** malenitaa

## Context

The model needs a reference population for three things: its priors, the "only X% of
profiles" figures, and its validation. That data ends up in production as aggregates, so the
license of the dataset decides whether they can be published.

Read on 2026-11-16 from the README of each MovieLens version:

| Version           | Generated  | Ratings    | Users                           | Redistribution        |
| ----------------- | ---------- | ---------- | ------------------------------- | --------------------- |
| `ml-32m`          | 2023-10-13 | 32,000,204 | 200,948, each rated at least 20 | allowed, same license |
| `ml-latest`       | 2023-07-20 | 33,832,162 | 330,975, each rated at least 1  | allowed, same license |
| `ml-latest-small` | 2018-09-26 | 100,836    | 610                             | allowed, same license |
| `ml-25m`          | 2019-11-21 | 25,000,095 | 162,541                         | not allowed           |

`ml-32m`, `ml-latest` and `ml-latest-small` say: "The user may redistribute the data set,
including transformations, so long as it is distributed under these same license conditions."
`ml-25m` says: "The user may not redistribute the data without separate permission."

All of them say the data "may be used for any research purposes", require acknowledging the
dataset, forbid implying endorsement, and say: "The user may not use this information for any
commercial or revenue-bearing purposes without first obtaining permission".

`ml-latest` says of itself that it "may change over time and is not an appropriate dataset for
shared research results".

## Decision

**synopsia uses `ml-32m` for validation and for the reference population. `ml-25m` is never
used.**

- The raw dataset is never versioned in the repo: it lives in the git-ignored `data/` folder.
- The aggregates that ship (priors, percentile tables, similarity tables) are
  "transformations". Their files are distributed under the MovieLens license conditions, not
  under MIT, and carry the citation.
- synopsia stays non-commercial, with no ads and no revenue, while it uses them.
- Films are matched to the catalog through `links.csv`, which gives the IMDb id of each one.
- `ml-latest-small` may be used for fast tests during development.

Citation: F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets: History and
Context. ACM Transactions on Interactive Intelligent Systems (TiiS) 5, 4: 19:1–19:19.
https://doi.org/10.1145/2827872

## Alternatives considered

| Alternative                                | Why not                                                                     |
| ------------------------------------------ | --------------------------------------------------------------------------- |
| `ml-25m`                                   | Its license does not allow redistribution, so aggregates could not ship     |
| `ml-latest`                                | It changes over time, so a published validation could not be reproduced     |
| Only profiles of synopsia users who opt in | It starts empty: the tools that need a population would not work for months |
| The data files in Toolboxd's public repo   | They are data about Letterboxd members taken from its API                   |

## Consequences

- `ml-32m` ends in October 2023. Films from 2024 on have no ratings there: for those the
  model leans on the attributes of the catalog.
- MovieLens has more studio films than the Letterboxd audience. "Only X% of profiles" against
  it can overstate how rare something is. The methodology page says so.
- Charging for synopsia or showing ads would need permission from GroupLens first.
- The license speaks of "research purposes". A free public tool with a published validation
  is arguably that, but the license does not say it. An email to GroupLens
  (grouplens-info@umn.edu) describing the use is pending.

## How it is verified

`git ls-files data/` is empty. Every shipped file derived from MovieLens sits next to a notice
with the license conditions and the citation.
