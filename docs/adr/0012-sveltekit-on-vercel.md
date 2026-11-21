# ADR-0012 · SvelteKit on Vercel, with the catalog shipped in the repository

**Date:** 2026-11-17 · **Status:** accepted, replaces ADR-0003 · **Author:** malenitaa

## Context

ADR-0003 put the app on our own VPS behind Caddy. There is no VPS and no domain yet, and the
site is meant to be public for everyone. A test site is needed now, to try features as they
land.

The server is small and stateless: the pages and one endpoint, `/api/catalog/candidates`,
which looks titles and years up in the film catalog. The catalog is built from Wikidata (CC0)
in several minutes, weighs 25 MB as JSON and 6.7 MB compressed, and until now lived only in the
git-ignored `data/catalog/`, so no host could build the app with it.

## Decision

**SvelteKit on Vercel with `@sveltejs/adapter-vercel`. The compressed catalog is committed in
`catalog/films.json.gz` and ships with the app as an asset.**

- Each pull request gets a preview deployment, which is the test site. `main` is production.
- The build picks the adapter by the `VERCEL` variable Vercel sets. Anywhere else it is still
  `adapter-node`, so the tests, `npm run preview` and the `Dockerfile` keep working.
- The server reads the catalog with `read` from `$app/server`, the way assets reach a Vercel
  function. `CATALOG_FILE` still points to another catalog on disk, as the end-to-end tests do.
- `npm run catalog` writes the compressed copy too, byte for byte the same for the same
  catalog, so a rebuild with no changes leaves git clean.

## Alternatives considered

| Alternative                                   | Why not                                                                                         |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Our own VPS (ADR-0003)                        | A server and a domain to pay and look after for a site that does not need them yet              |
| GitHub Pages                                  | Static only: the catalog would go whole to every phone; Pages on a private repository is paid   |
| Cloudflare Workers                            | 128 MB per isolate: the catalog index does not fit without rebuilding the lookup                |
| Catalog in Vercel Blob or a GitHub release    | One more service and one more key in the build, for a file git can carry                        |
| Building the catalog from Wikidata each build | Several minutes and about 130 queries per deploy, and a deploy that fails when Wikidata is slow |

## Consequences

- The Hobby plan of Vercel is for non-commercial use. If synopsia earns money, it moves to a
  paid plan or back to a VPS; the `Dockerfile` keeps that door open.
- Vercel keeps request logs (path, time, status) of its own. The app still logs no body, so no
  title, rating or username reaches them.
- The repository grows by about 7 MB each time the catalog changes. It changes when someone
  rebuilds it, not on every deploy.
- The compressed catalog is also served as a static asset under `/_app/immutable/`. It is CC0,
  so that is not a problem, but it is not a secret either.
- The stage 3 database comes from a separate provider; this ADR does not choose it.

## How it is verified

`VERCEL=1 npm run build` writes `.vercel/output/` with the catalog inside the function. With
`npm run build` and `node build`, `/api/catalog/candidates` finds a film with no
`CATALOG_FILE`. On Vercel, the preview deployment of each pull request answers `/health`.
