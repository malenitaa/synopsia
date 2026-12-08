# synopsia

**Film tools built on your Letterboxd or IMDb export: what to watch from your watchlist, how
compatible you are with another person, and what to watch as a group; soon, from the Buenos
Aires showtimes.**

> Status: **work in progress**. It reads a Letterboxd or IMDb export, rolls the dice on your
> watchlist, compares two people with an interval, recommends films, finds similar films and
> builds a profile code. Showtimes and people with your taste are still to come:
> [CHANGELOG.md](CHANGELOG.md) lists what exists. The roadmap is in
> [Issues](https://github.com/malenitaa/synopsia/issues). synopsia is not affiliated with
> Letterboxd.

## What it does

The tools [Toolboxd](https://letterboxd.tools) offered for Letterboxd users until it closed
on 2026-11-20, plus its own. Everything comes from the
export each person brings; to compare with someone who has no export at hand, you can give their
Letterboxd username instead.

- **Roll the dice** (`/dice`): a random film from your watchlist.
- **Pick as a group** (`/group`): each person builds their profile code, and you get the films
  that the most people in the group have on their watchlist.
- **Compare two people** (`/compare`): how compatible they are, with an interval that widens
  when there is little data, reading each rating on the scale of the person who gave it. Each
  person brings an export, a profile code or a Letterboxd username.
- **Show what they have in common:** directors and cast they both like, how common that match
  is, the film one has watched and the other will love, and where they clash.
- **Recommendations** (`/recommendations`) and **similar films** (`/similar`).
- **Buenos Aires showtimes** (`/showtimes`): the films on in the city's cinemas this week,
  with where and when, in the order your taste predicts you would like them.

## Still to come

- **Buenos Aires showtimes for a group:** for 3 to 6 people, the film where it is most likely that nobody
  leaves regretting it.
- **A map** of ten thousand films with your history on top.
- **People with your taste,** only among those who chose to appear.

A statistical model decides; no LLM is involved. How it is calculated and how it was validated
is in [docs/methodology.md](docs/methodology.md).

## What it sends and to whom

- **Your export:** it is read in your browser and is not uploaded.
- **A Letterboxd username,** only if you give one to compare with: the server reads that
  public profile for you, stores nothing and logs nothing. It is against Letterboxd's terms,
  and [ADR-0018](docs/adr/0018-read-public-letterboxd-profiles.md) says why it does it anyway.
- **The synopsia server:** it receives the title and year of your films to look them up in the
  film catalog, and from an IMDb export the id IMDb gives each film. It never receives your
  ratings, and it does not store or log what it is asked.
  The posters and photos a comparison shows are asked for by the id of the film or person in
  the address, so the host's request logs can show which ones a comparison displayed.
- **The showtimes:** the server reads them from the file [Sitedigo](https://sitedigo.com/)
  publishes, or from our own file, which a scheduled job writes a few times a day by reading the
  cinema chains, and sends nothing about you to either. The order by your taste is worked out in
  your browser. See [ADR-0021](docs/adr/0021-showtimes-from-sitedigo.md) and
  [ADR-0023](docs/adr/0023-our-own-showtimes.md).
- **The share link:** it carries the result, not your history.
- **Your profile code:** it carries what you choose, only your watchlist or your history with
  ratings. It does not go through the server, as text, as a file or as a link (the code rides
  after the `#`). Whoever receives it sees what it carries.
- **Cookies:** none.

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

- **Roadmap:** [Issues](https://github.com/malenitaa/synopsia/issues).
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
