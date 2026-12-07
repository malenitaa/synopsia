# ADR-0017 · What search engines read

**Date:** 2026-11-21 · **Status:** accepted · **Author:** malenitaa

## Context

The site lives at `synopsia.vercel.app`, a subdomain of a shared host, with nothing that told a
search engine what each page is: every page had only a title, the home page's was the bare
name, and there was no sitemap. ADR-0015 keeps the UI in English only, but many of the people
it is for search in Spanish.

## Decision

**Every page sets its title, description, canonical address and Open Graph tags through
`src/ui/Seo.svelte`; the site serves `robots.txt` and `sitemap.xml`; the home page carries
schema.org data with Spanish terms. No page is in Spanish.**

- The canonical address is always `https://synopsia.vercel.app` plus the path, without the
  query: a page opened with a username or a code is indexed as the page itself, and a preview
  deployment never names itself.
- Titles and descriptions live in `src/ui/i18n/en.ts`, next to the rest of the page.
- Spanish appears only in the structured data (`src/ui/seo.ts`): a descriptive
  `alternateName` and keywords. It does not change what a person reads, so ADR-0015 stands.
- No `hreflang`: there is no Spanish page to point to.

## Alternatives considered

| Alternative                     | Why not                                                                |
| ------------------------------- | ---------------------------------------------------------------------- |
| A Spanish landing page at `/es` | Spanish text to keep in step again, the cost ADR-0015 removed          |
| Bring back the Spanish catalog  | Reverses ADR-0015                                                      |
| A sitemap built by an endpoint  | Nine fixed pages; a static file is simpler and a test keeps it in step |

## Consequences

- A search in Spanish matches the site mostly through the Spanish terms in the structured
  data; it ranks lower than it would with a Spanish page.
- A new page needs its `pageTitle` and `metaDescription`, the `<Seo>` component and a line in
  `static/sitemap.xml`; the test fails otherwise.
- Shared links show a title and description but no image yet.

## How it is verified

`test/criteria/ac-59-search-engines.test.ts` and `e2e/ac-59-search-engines.spec.ts`.
