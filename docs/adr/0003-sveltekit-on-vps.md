# ADR-0003 · SvelteKit with the Node adapter, on our own VPS

**Date:** 2026-11-15 · **Status:** replaced by ADR-0012, public-profile reading retired by ADR-0006 · **Author:** malenitaa

## Context

From stage 1 some server is needed, even if it stores nothing: the TMDB key cannot go in the
browser and the Letterboxd public profile cannot be read from another page because of CORS.
The web app has to load quickly on a mid-range phone and build the image for stories. In
stage 3 a database appears.

## Decision

**SvelteKit with `@sveltejs/adapter-node`, in a container behind Caddy on our own VPS, with
Docker Compose.**

- The pages and the stateless endpoints (`/api/catalog`, `/api/letterboxd`) live in the same
  app.
- The TMDB cache goes in memory or on the container's disk, never for more than 6 months (TMDB
  terms).
- The stage 3 database is added to the same `compose.yml`.

## Alternatives considered

| Alternative                       | Why not                                                                                                                     |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Next.js                           | More JavaScript on the phone and more cache magic; built for Vercel                                                         |
| Astro with islands                | Very good for content; here almost the whole page is interactive                                                            |
| Vite SPA + separate server (Hono) | Two apps to deploy and two places for routing                                                                               |
| Cloudflare Pages + Workers        | Free and handles spikes, but stage 3 needs another database and another provider; the door stays open by switching adapters |

## Consequences

- Svelte 5 is newer than React and agents sometimes mix in Svelte 4 syntax. `svelte-check`
  runs in CI and stops the PR.
- Moving to Cloudflare means changing the adapter, not the domain.
- The `devops` agent builds the deploy; until then `scripts/deploy.sh` does nothing.

## How it is verified

`npm run build` generates `build/` and `node build` starts the app on the port in `PORT`.
