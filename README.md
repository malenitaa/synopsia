# afinidad

**Film tools built on your Letterboxd or IMDb export: what to watch from your watchlist, how
compatible you are with another person, and what to watch as a group from the Buenos Aires
showtimes.**

> Status: **work in progress**. It reads a Letterboxd export, rolls the dice on your
> watchlist, compares two exports and builds a profile code, all still unstyled. The rest is
> pending: [CHANGELOG.md](CHANGELOG.md) lists what exists. The roadmap is in
> [Issues](https://github.com/malenitaa/afinidad/issues). Working name. afinidad is not affiliated with
> Letterboxd.

## What it will do

The tools Toolboxd offered, which shuts down on 2026-11-20, plus its own. Everything comes
from the export each person brings: afinidad does not read your Letterboxd account.

- **Roll the dice:** a random film from your watchlist.
- **Pick as a group:** each person builds their profile code, and you get the films that the
  most people in the group have on their watchlist.
- **Compare two people:** how compatible they are, with an interval that widens when there is
  little data, reading each rating on the scale of the person who gave it.
- **Show what they have in common:** directors, actors, decades, countries and composers, from
  the rarest to the most common, the film one has watched and the other will love, and where
  they clash.
- **Recommendations, similar films and a map** of ten thousand films with your history on
  top.
- **Buenos Aires showtimes:** for 3 to 6 people, the film where it is most likely that nobody
  leaves regretting it.
- **People with your taste,** only among those who chose to appear.

A statistical model decides; no LLM is involved. How it is calculated and how it was validated
will be in [docs/methodology.md](docs/methodology.md).

## What it sends and to whom

- **Your export:** it is read in your browser and is not uploaded.
- **The afinidad server:** it receives the title and year of your films to look them up in the
  film catalog. It never receives your ratings, and it does not store or log what it is asked.
- **The share link:** it carries the result, not your history.
- **Your profile code:** it carries what you choose, only your watchlist or your history with
  ratings. It does not go through the server. Whoever receives it sees what it carries.
- **Your language:** a `locale` cookie remembers the language you pick, and nothing else is
  stored.

## Run and test

You need Node 24.

```bash
npm ci
npm test            # unit and integration tests
npm run lint        # Biome, svelte-check and the public tree check
npm run test:e2e    # Playwright (needs npx playwright install chromium)
npm run dev         # http://localhost:5173
```

## Roadmap, contributing, security

- **Roadmap:** [Issues](https://github.com/malenitaa/afinidad/issues).
- **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md).
- **Security:** [SECURITY.md](SECURITY.md), to report in private.
- **Changes:** [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE). It covers the code. Two folders hold data, not code:

- `catalog/`: built from Wikidata, which is CC0.
- `movielens/`: aggregates derived from the MovieLens 32M dataset. They are **not under MIT**:
  they ship under the MovieLens license conditions, for no commercial purpose, as
  [its notice](movielens/NOTICE.md) says.

The MovieLens dataset itself and the data from TMDB and the showtimes belong to their owners
and are not in this repo.
