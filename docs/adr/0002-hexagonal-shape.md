# ADR-0002 · Hexagonal architecture

**Date:** 2026-11-15 · **Status:** accepted, public-profile reading retired by ADR-0006 · **Author:** malenitaa

## Context

synopsia reads from five external sources (Letterboxd export, IMDb export, Letterboxd public
profile, TMDB, showtimes) and from a reference population built offline. It will live for
months and an agent writes the code. The logic that matters, the model, has to be testable
without network.

## Decision

**Domain, ports and adapters, with the dependencies pointing inward.**

```
src/
  domain/        types (Film, Signal, Profile, Compatibility) and use cases; no network or frameworks
  ports/         interfaces the domain asks for: history, catalog, population, showtimes, random
  adapters/      letterboxd-export, imdb-export, letterboxd-public, tmdb, population, showtimes, errors
  ui/            Svelte components
  routes/        SvelteKit pages and endpoints; they only call the composition
  composition.ts the only place that plugs adapters into use cases
test/            mirror of src/, with fakes in test/fakes/
e2e/             Playwright flows
```

- One port per need of the domain, not per external system: `Catalog` resolves a film to its
  metadata, whether it comes from TMDB or from another source.
- `src/domain/` only imports from `src/domain/` and `src/ports/`, and the ports only from the
  domain. A test enforces it.

## Alternatives considered

| Alternative                   | Why not                                                                                              |
| ----------------------------- | ---------------------------------------------------------------------------------------------------- |
| Folders by concept, no layers | With five external sources, the agent ends up calling TMDB from the model and the tests need network |
| One service per source        | Six services for a small team                                                                        |

## Consequences

- Swapping TMDB for another metadata source means writing a new adapter.
- There are more files than in a flat project; each one is small.

## How it is verified

`test/architecture/isolated-domain.test.ts` fails if a file in `src/domain/` or `src/ports/`
imports something from outside or uses `fetch`.
