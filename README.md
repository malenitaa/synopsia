# synopsia

**Film tools built on your Letterboxd or IMDb export: what to watch from your watchlist, how
compatible you are with another person, what to watch as a group, and what is on this week in
Buenos Aires cinemas.**

> Status: **work in progress**. It reads a Letterboxd or IMDb export, rolls the dice on your
> watchlist, compares two people with an interval, recommends films, finds similar films, builds
> a profile code and shows the Buenos Aires showtimes. [CHANGELOG.md](CHANGELOG.md) lists what
> exists. The roadmap is in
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
- **The showtimes:** a scheduled job gathers what the cinemas publish a few times a day and
  writes one file. The server reads that file and sends nothing about you. The order by your
  taste is worked out in your browser. See [ADR-0023](docs/adr/0023-our-own-showtimes.md).
- **Your profile code:** it carries what you choose, only your watchlist or your history with
  ratings. It does not go through the server, as text, as a file or as a link (the code rides
  after the `#`). Whoever receives it sees what it carries.
- **Links to other sites,** only if you press them: Dónde ver, with the TMDB id of the film, the
  cinemas' own pages and Letterboxd's export page. Nothing about you or your history goes with them.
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

[MIT](LICENSE). It covers the code. Three folders hold something else:

- `catalog/`: built from Wikidata, which is CC0.
- `movielens/`: aggregates derived from the MovieLens 32M dataset. They are **not under MIT**:
  they ship under the MovieLens license conditions, for no commercial purpose, as
  [its notice](movielens/NOTICE.md) says.
- `static/pairs/`: the posters of the five film pairs, from TMDB. They are **not under MIT**:
  they belong to their owners.

The MovieLens dataset itself, the rest of the data from TMDB and the showtimes belong to their
owners and are not in this repo.
