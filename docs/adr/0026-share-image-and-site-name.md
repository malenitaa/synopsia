# ADR-0026 · A share image, the name of the site and titles in the words people search

**Date:** 2026-12-21 · **Status:** accepted · **Author:** malenitaa

## Context

ADR-0017 gave every page a title, a description and a canonical address, and ADR-0025 made each
language a page of its own with `hreflang`. Lighthouse on a phone scores the pages 99 to 100 for
performance and 100 for SEO, so what is left is what it does not measure:

- A shared link showed no image. Links to the site travel mostly through WhatsApp and Instagram,
  where a preview without an image is easy to scroll past.
- The site lives on `synopsia.vercel.app`, a subdomain of a shared host, and stays there. A
  search result names a site by what its home page says it is called, and the host otherwise.
- The title of each tool was the name it has in the menu, such as "Compare" or "Roll the dice":
  words nobody types into a search box.

## Decision

**Every page announces a 1200 × 630 image in its own language; the home page names the site as
schema.org `WebSite` data; the title of each tool says what it does in the words people search.**

- The images live in `static/share/`, one per language. `scripts/build-share-image.ts` draws them
  from the `share` section of the catalogs, in the site's look, with the browser Playwright
  already installs. They are files and not an endpoint: two fixed images do not need a server.
- The head gives the image's address, size and alternative text, and asks for the large preview.
- The `WebSite` data names the site `synopsia` at its root address, the same in both languages.
- Titles name the task and, where it is the term people use, Letterboxd: "Letterboxd
  compatibility: compare film taste", "Cartelera de cine de Buenos Aires". The menu keeps its
  short names.

## Alternatives considered

| Alternative                               | Why not                                                             |
| ----------------------------------------- | ------------------------------------------------------------------- |
| An image drawn by an endpoint per page    | A dependency and a server function for two images that never change |
| One image for both languages              | A Spanish link would preview in English                             |
| An image with no words, only the wordmark | Says nothing about what the site does                               |
| A domain of our own                       | Not wanted: the site stays on the Vercel subdomain                  |

## Consequences

- A change to `share` in a catalog needs `npm run share-image`; the test fails if an image is
  missing or not 1200 × 630.
- A new tool page needs a title of four words or more that is not its name in the menu.
- What is left is outside the code: telling Google and Bing that the site exists and sending them
  the sitemap.

## How it is verified

`test/criteria/ac-59-search-engines.test.ts` and `e2e/ac-59-search-engines.spec.ts`.
