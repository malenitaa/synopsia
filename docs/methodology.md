# Methodology

How synopsia computes compatibility, with which data, and how it was checked. To use the web,
see the [README](../README.md).

> Status: the model is in the app: `/compare` shows the compatibility of two people, computed
> in the browser. The reference population, the settings of the taste profile and the
> calibration of the compatibility come from MovieLens 32M, fitted and checked with the app's
> code on 2026-11-17.

## What the percentage means

The compatibility of two people is the probability that, for a film both watch, both land on
the same side of their own average: both liked it more than they usually like films, or both
liked it less.

- **Each rating is read on the scale of the person who gave it.** A 3 from someone who rates
  low is worth a 4.5 from someone who rates high.
- **Films that split opinions count more.** Each film has a weight between 0.5 and 2,
  proportional to how spread its ratings are in the reference population. Agreeing on a film
  nearly everyone likes still counts, at least half as much as an average film.
- **How rare a film is does not change the percentage.** Only how much it splits opinions does.
- **It always comes with a 90% interval.** Fewer films in common, wider interval.

What the numbers look like, for a pair whose profiles start at the base rate:

| Pair                                | Compatibility | 90% interval |
| ----------------------------------- | ------------- | ------------ |
| The average pair                    | 57.8%         |              |
| Nothing in common yet               | 58%           | 43 to 72     |
| 5 films in common, 4 agreements     | 61%           | 47 to 74     |
| 200 films in common, 130 agreements | 64%           | 59 to 69     |
| 200 films in common, all agreements | 94%           | 91 to 96     |
| 200 films in common, no agreements  | 8%            | 5 to 11      |

On held-out pairs, what the model said averaged from 47% in its lowest group to 77% in its
highest (see Calibration). A 58% is an average pair, not a bad one: two people picked at
random agree on a little more than half of the films.

## How it is shown

The probability goes as it is, with its interval, and next to it where the pair falls among
pairs: "more compatible than 80% of pairs".

- **The probability is not rescaled.** Stretched to run from 0 to 100 it would look better and
  stop being a probability: it could no longer be checked against what happens.
- **The place among pairs comes from the reference population:** the share of its pairs whose
  compatibility is lower. It is given for both ends of the interval too, so with few films in
  common it reads as a range.
- **It is a comparison with MovieLens pairs,** not with Letterboxd members.
- **How the pairs are measured.** The 287,561 pairs of the base rate, each with 25 films in
  common or more, each computed as a pair would be in the app: starting where the average pair
  does, worth 32 films, moved by its films in common. The file keeps the compatibility at
  every hundredth of them: 5% of pairs are below 47.9%, half below 57.7%, and 95% below 67.3%.

| Pair                                | Compatibility | More compatible than             |
| ----------------------------------- | ------------- | -------------------------------- |
| Nothing in common yet               | 58%           | 51%, between 1% and 99% of pairs |
| 5 films in common, 4 agreements     | 61%           | 70%, between 4% and 99%          |
| 200 films in common, 130 agreements | 64%           | 86%, between 57% and 98%         |
| 200 films in common, all agreements | 94%           | every pair of the table          |

With few films in common the place among pairs is a wide range, and it is shown as one.

## How it is computed

1. **Own scale.** Each rating becomes a number of deviations above or below that person's own
   mean.
2. **Films in common.** For each film both watched, they agree if both are above their mean or
   both below. Agreements and disagreements are added up with the weight of each film. A film
   also counts by how strong the two signals are: two ratings count as one film, a rating and
   a film only watched as a quarter, two films only watched as a sixteenth.
3. **Taste profiles.** For a set of reference films, each person's taste profile gives the
   probability that they would like each one. From those, the probability that the two agree,
   with each film weighted by how much it splits people. Profiles are uncertain and pull toward
   the middle, so a line fitted on the pairs of the reference population turns that into the
   agreement pairs show, kept between 5% and 95%. This is what is left when there are few or
   no films in common.
4. **Putting them together.** The result is a Beta distribution: the taste profiles set where
   it starts, worth a fixed number of films, and the films in common move it. On MovieLens 32M
   that number came out at 32 films.
5. **The interval** is the 5th to the 95th percentile of that distribution.

## The taste profile

For each person, the model explains each of their ratings as a sum:

    rating on own scale = how the film does in general
                        + what this person adds for its genres, decade, countries,
                          directors, cast and composers
                        + noise

- **Each kind of attribute contributes the average of its values.** A film with 15 cast
  members contributes the average of what the person adds for those 15.
- **Every effect starts at zero and needs evidence to move.** How much evidence is set per
  kind of attribute. A director the person saw once barely moves, so a prediction for that
  director leans on the genre, decade and country of the film.
- **The answer is exact, not sampled.** With normal priors and normal noise the posterior has
  a closed form. It gives each prediction its own uncertainty.
- **At most 600 attributes per person,** the ones that show up in the most of their films.

How fast each kind of attribute is believed, chosen on MovieLens 32M (see Validation). A lower
number means it is believed sooner:

| Genre | Cast  | Director | Decade | Country | Composer |
| ----- | ----- | -------- | ------ | ------- | -------- |
| 2     | 0.125 | 5        | 10     | 40      | 12.5     |

Cast is believed soonest: what a person adds for the people in a film says more about their
next rating than its country does. The noise of a rating is 0.651, in deviations squared of
the person's own scale.

## Recommendations

`/recommendations` uses the same taste profile, in the browser.

- **Which films:** the 10,000 most rated films of the reference population that are in the
  catalog. The browser asks for the whole list, in four parts, so the server never learns
  whose list it is.
- **Which order:** by what the profile predicts, from the most liked. Ties go by catalog id.
  Every candidate is ordered by its estimate; the range is worked out only for the ones shown.
- **What it shows:** the prediction in the stars of the person's export, with the range where 9
  out of 10 of their ratings of that film would land. That range is wide: on held-out ratings
  the profile misses by 0.88 deviations of the person's own scale (RMSE).
- **Never a film already watched:** not when it was recognized in the catalog, and not when a
  candidate has the title of a watched film and a year at most one off.
- **Newer films are not candidates:** MovieLens ends in October 2023.

## What two people have in common

`/compare` lists the directors and cast both people rated high, their favorites side by side,
and a bridge film for each of them.

- **In common** is a director or cast member with three or more films that each person rated
  above their own mean. It is a count, not an estimate. A taste profile was tried first, and
  it could not tell liking an actor from liking the films they are in: for a cast member, the
  90% interval of what a person adds was about 6.7 deviations of their own scale wide. The
  count does not claim either: it says how many films, and the page says so.
- **Left out:** composers, countries and decades. A composer mostly follows a director (Hans
  Zimmer comes with Christopher Nolan), and a country or a decade says little. Someone who
  directs and acts in the same films comes once, as a director.
- **Order:** up to three directors and three cast members, the most films rated high by both
  first.
- **How common:** the share of the 200,948 people of MovieLens 32M with a film in the catalog
  who rated three or more films of that person above their own mean, with a 90% Wilson
  interval. Someone fewer than 20 of them have is not in the table, and the page says "fewer
  than" that share.
- **Side by side:** for each person, the director and the actor or actress with the most films
  they rated above their own mean, three or more. It is shown only inside a comparison, next
  to the other person's.
- **The bridge films:** for each person, among the favorites of the other that they have not
  seen, the one their profile predicts they would like the most, shown with the range of stars
  they would probably give it. Only a film predicted above what they usually like: otherwise
  there is none for them.
- **What reaches the server:** the table is asked for as a whole. The names of the people
  shown are asked for by their Wikidata ids, which come from the films already looked up in
  the catalog; no rating goes with them.
- **Its bias:** MovieLens is not Letterboxd, its people rated mostly English-language films,
  and it ends in October 2023. Someone recent or outside that cinema has few people in the
  table, so they read as rarer than they are among Letterboxd members.

## Similar films

`/similar` finds the films the people of MovieLens rate the same way as the one picked.

- **Which films:** the same 10,000 most rated films the recommendations come from. Further
  down that list fewer people rated both films of a pair: half of the pairs shown have 211
  people or fewer behind them, against 785 when the list stopped at 5,000.
- **How alike two films are:** each rating is read on the person's own scale, and the two films
  are compared over everyone who rated either (cosine similarity, a missing rating counting as
  the person's mean). A pair needs 20 people who rated both, and the value is pulled toward
  zero as if 50 more people had rated both without agreeing or disagreeing, so a pair few
  people rated does not jump to the top. A film that goes against the one picked is never
  similar to it.
- **The reason why:** how many people rated both and the share of them who liked or disliked
  both, plus what the two films have in common in the catalog: director, composer, cast,
  genre, country and decade, named as Wikidata names them.
- **What reaches the server:** the catalog id of the film picked, nothing else.

## Signals used

| Signal                         | How it enters                                                                                                | Checked?                                |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| Rating                         | On the person's own scale                                                                                    | Yes, on MovieLens 32M                   |
| Like without a rating          | As the average of that person's own rated and liked films; 1.0 deviations above their mean if they have none | No: MovieLens has no likes              |
| Rewatch without a rating       | As the average of that person's own rated and rewatched films; 0.8 above their mean if they have none        | No: MovieLens has no rewatches          |
| Watched, no rating and no like | Weakly positive: 0.25 above their mean, counted as a quarter of a rating                                     | No: these two numbers are an assumption |
| On the watchlist               | Not an opinion. It never counts as agreement or disagreement                                                 | Not applicable                          |

- **A rating wins.** A rated film counts by its rating, liked and rewatched or not.
- **A like or a rewatch is never read as negative.** If the person's rated and liked films
  average at or below their mean, the like counts as 1.0 above it; for rewatches, 0.8.
- **Liked and rewatched, with no rating:** the higher of the two values.
- **A film exactly on the person's mean** is no evidence of agreement or disagreement.

## Reference population and its biases

Built on 2026-11-17 from MovieLens 32M with `npm run population`. Two runs over the same
dataset write the same file.

| What                                                | Number               |
| --------------------------------------------------- | -------------------- |
| People                                              | 200,547 of 200,948   |
| Ratings of films in the catalog in the film scores  | 31,200,206 (97.6%)   |
| Ratings held out to fit the taste profile           | 49,014 of 988 people |
| MovieLens films found in the catalog                | 43,720 of 87,585     |
| MovieLens films with 20 ratings or more found in it | 20,211 of 23,350     |
| Films in the file                                   | 20,170               |
| Typical spread of a film, in deviations             | 0.914                |
| Films in common on which a pair agrees              | 57.8%                |

- **What the file holds.** Per film, how it does in general and how much it splits opinions,
  and the settings of the taste profile. No person and no single rating.
- **Held-out ratings.** 0.5% of the people, drawn with a fixed seed, have 30% of their ratings
  held out. Those never reach the film scores, so the taste profile is judged on ratings
  nothing in the file has seen.
- **How a film's numbers are computed.** Each rating is first read on the scale of the person
  who gave it. The film's general score is the mean of those, and its spread is how far apart
  they are. Both start from an average film, worth 5 ratings: a film with few ratings stays
  near average.
- **The 401 people left out** gave every film the same rating, so there is nothing to tell
  apart.
- **Films with fewer than 20 ratings are left out,** so no single rating can be read back from
  the file. They count as an average film with a typical spread, like a film MovieLens does
  not have.
- **Half of the MovieLens films are not in the catalog,** but they are little-rated ones: they
  add up to 2.3% of the ratings. Films are matched by IMDb id.
- **How the 57.8% is measured.** 2,000 people are drawn with a fixed seed; every pair of them
  with 25 films in common or more counts, 287,561 pairs. Drawing other people moved it between
  57.5% and 57.9%. Asking for 10 films in common gave 57.6%, and for 50, 58.2%.
- **Why a film starts worth 5 ratings.** In the prototype, 5 predicted held-out ratings better
  than 2, 10 or 20. It was not chosen again on MovieLens 32M: each try means fitting the taste
  profile again, and that takes about 45 minutes.
- **The weights are mild.** A film weighs its spread over the typical one, kept between 0.5
  and 2. Eight films in ten weigh between 0.82 and 1.16; 6 films reach 2 and none goes down
  to 0.5.
- **MovieLens is not Letterboxd.** "Only X% of profiles" against it can overstate how rare a
  taste is, and the validation below holds for MovieLens people, not for Letterboxd members:
  - **Which films:** more studio films. Its ratings end in October 2023, so newer films have
    no general score.
  - **Who rates:** people on a site that asks for ratings to give recommendations, each with
    at least 20. A Letterboxd member logs what they watch as a public diary and does not have
    to rate it. How differently the two rate has not been measured.
  - **What they give:** MovieLens has only ratings. It has no likes, rewatches or films logged
    without a rating, so how synopsia reads those is not checked against anything.
  - **The scale:** both use half stars from 0.5 to 5.

## Validation

The model is not published in the app unless it beats both baselines below and its
calibration error is 5 points or less. `npm run population` writes these results to
`data/population/validation.json`, and the acceptance tests check them there. The dataset is
not in CI, so in CI those tests are skipped.

### Predicting hidden ratings

On MovieLens 32M, with the app's own code, run on 2026-11-17 by `npm run population`. For each
of the 988 held-out people, the taste profile learns from 70% of their ratings. How fast each
kind of attribute is believed and the noise are chosen on another 10%. The last 20% is only
for the error below.

| Prediction                   | Error (RMSE) on own scale |
| ---------------------------- | ------------------------- |
| The person's own mean        | 1.021                     |
| How the film does in general | 0.928                     |
| The taste profile            | 0.882                     |

Over 32,674 test ratings, the profile's error is 5.0% lower than the film's general score and
13.6% lower than the person's mean. Its 90% interval contained 90.7% of the test ratings: the
noise, estimated on ratings the profiles had not seen, gives intervals of the right width.

How the settings were chosen: one kind of attribute at a time, a quarter, half, twice and four
times its strength were tried, keeping whichever predicted the 10% best, until a full round
changed nothing. It started at the prototype's values. One more round from the result found
nothing better.

The prototype on `ml-latest-small` (607 people) had given 0.908 for the profile against 0.956
for the film, and its interval contained only 86.2%: there the noise was estimated on ratings
the model had seen.

### Calibration

On MovieLens 32M, with the app's own code. Pairs of the 988 held-out people with 25 films in
common or more. A film both kept for the test is hidden and predicted; a film neither kept for
it counts as a film in common; the profiles learn only from the 70% they saw. Half of the
pairs, drawn with a fixed seed, choose the line of the profiles and how many films the start
is worth; the other half, 32,487 pairs with 97,188 hidden films, are below.

| It said | It happened | Hidden films, weighted |
| ------- | ----------- | ---------------------- |
| 46.7%   | 48.5%       | 9,544                  |
| 52.9%   | 54.7%       | 20,479                 |
| 57.5%   | 57.4%       | 31,424                 |
| 62.2%   | 61.7%       | 23,134                 |
| 67.0%   | 65.6%       | 9,887                  |
| 71.8%   | 72.0%       | 2,331                  |
| 76.7%   | 76.3%       | 209                    |

Calibration error: 0.87 points. The line came out with a slope of 2.0: profiles pull toward
the middle, so what they predict is stretched. The start is worth 32 films.

Whether two people agree on one given film stays hard to predict:

| Prediction for a hidden film               | Squared error (Brier) |
| ------------------------------------------ | --------------------- |
| Always the base rate                       | 0.2433                |
| The base rate moved by the films in common | 0.2407                |
| The profiles moved by the films in common  | 0.2406                |

The model is 1.1% better than always the base rate, nearly all of it from the films in
common. Starting from the two profiles instead of the base rate adds 0.03%: on MovieLens the
profiles say very little about whether two people will agree.

### Speed

Two profiles of 3,000 films with 1,000 in common: 150 ms in total on a laptop (Node 24, Apple
M4). Not measured on a phone.

## What is not validated yet

- **Likes, rewatches and watched-only films.** MovieLens only has ratings.
- **The interval of the compatibility.** The true compatibility of a pair cannot be observed,
  so the interval was checked only for narrowing with more films in common.
- **What the profiles add to a pair.** On MovieLens they barely improve on starting every
  pair at the base rate. Whether that holds for Letterboxd profiles, which have more films
  each, is not known.
- **Two numbers of the reference population.** That a film starts worth 5 ratings comes from
  the prototype, and the minimum of 20 ratings is a choice. Neither was tuned on MovieLens 32M.
- **The rule that keeps 600 attributes,** which counts all kinds together. It was not compared
  with keeping every genre, decade and country first.

## Data and licenses

- **Wikidata:** CC0. It gives the attributes of each film.
- **MovieLens:** F. Maxwell Harper and Joseph A. Konstan. 2015. The MovieLens Datasets:
  History and Context. ACM Transactions on Interactive Intelligent Systems (TiiS) 5, 4:
  19:1–19:19. https://doi.org/10.1145/2827872. Used for research, not for commercial purposes.
  Files derived from it ship under its license conditions.
- **TMDB:** only for posters, synopses and photos of people, to show them. It does not feed the model.
