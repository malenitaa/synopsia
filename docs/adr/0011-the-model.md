# ADR-0011 · The model: a ridge taste profile and a Beta compatibility

**Date:** 2026-11-16 · **Status:** accepted · **Author:** malenitaa

## Context

synopsia needs a model that gives a compatibility with an interval, a taste profile that leans
on genre, decade and country when it knows little about a director, and signals of different
strength. It runs in TypeScript in the browser (ADR-0001), takes film attributes from Wikidata
(ADR-0008) and a reference population from MovieLens (ADR-0009).

A prototype was run on 2026-11-16 on `ml-latest-small`: 607 people and 98,788 ratings matched
to the catalog. The method and every number are in [the methodology](../methodology.md).

## Decision

**Two pieces with closed-form answers: a Bayesian ridge regression per person for the taste
profile, and a Beta distribution per pair for the compatibility.**

Taste profile:

- A rating on the person's own scale is the film's general score, plus what the person adds
  for its attributes, plus noise. Each kind of attribute contributes the average of its values.
- Normal priors centered at zero, one strength per kind of attribute. The posterior is solved
  exactly with a Cholesky factorization. At most 600 attributes per person.
- The hierarchy asked for comes from the shrinkage: an attribute with little evidence stays
  near zero and the prediction rests on the others.

Compatibility:

- It is the probability that, for a film both watch, both are on the same side of their own
  mean, with each film weighted between 0.5 and 2 by how much it splits opinions.
- Posterior `Beta(k·m + A, k·(1 − m) + B)`: `A` and `B` are the weighted agreements and
  disagreements on films in common, `m` is the agreement the two taste profiles predict, and
  `k` is how many films the prior is worth.
- The interval is the 5th to 95th percentile. No sampling is needed for either piece.

How it is shown: the probability as it is, with its interval, and next to it the share of
pairs of the reference population that are less compatible, also for both ends of the
interval. With the average pair at 58.5%, the number alone would read as low.

Signals: a like or a rewatch without a rating enters as the average of that person's own rated
and liked, or rewatched, films. A film only watched enters weakly. The watchlist is not an
opinion.

## Alternatives considered

| Alternative                                         | Why not                                                                                                              |
| --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Matrix factorization on co-ratings, as Toolboxd did | It needs film factors trained on a population like the users: MovieLens ends in 2023 and newer films would have none |
| MCMC with a probabilistic programming library       | It does not run in a browser in the time a person waits                                                              |
| Correlation of the two people's ratings             | No natural interval, unstable with few films in common, and nothing to say with none                                 |
| Rescaling the number to run from 0 to 100           | It stops being a probability and can no longer be calibrated                                                         |
| Agreement without weights                           | A match on a film that splits opinions has to count more than one on a film nearly everyone likes                    |
| A diagonal approximation of the posterior           | It understates uncertainty when attributes go together; the exact solve takes 77 ms for two profiles of 3,000 films  |

## Consequences

- **It beats the baselines in the prototype.** Error on hidden ratings 0.908 against 0.956 for
  the film's general score and 1.027 for the person's mean.
- **Compatibilities sit in a narrow band.** The average pair is at 58.5% and the estimates for
  real pairs ran from about 47% to 72%; 200 agreements out of 200 give 90%.
- **Calibration is good and individual films stay hard.** 0.41 points of calibration error,
  and about 1% better than always answering the base rate.
- **The prior strength is not settled.** The prototype chose 64 films, with 32 almost as good.
  At 64, 5 films in common give an interval 19 points wide; at 32, 26 points.
- **The noise has to be estimated on unseen ratings.** Estimated on seen ones, the 90%
  interval of a prediction contained 86.2%.
- **Seeded Monte Carlo is not needed for these two pieces.** The seeded random port stays for
  what does need it.
- **Likes, rewatches and watched-only films are not validated:** MovieLens only has ratings.

## How it is verified

The acceptance criteria AC-08 to AC-21 for the pieces, and AC-27 and AC-28 on MovieLens 32M
with the app's own code.
