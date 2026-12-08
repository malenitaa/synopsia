# ADR-0025 · The UI is in English and Spanish, and the address says which

**Date:** 2026-12-08 · **Status:** accepted · **Author:** malenitaa

## Context

ADR-0015 left the UI in English only, to write each string once. Since then the site got a
showtimes page for Buenos Aires, and it is made there: the people it is first for read Spanish.
A browser's translator does not cover them, because the in-app browsers of Instagram and
WhatsApp, where a link to the site is usually opened, do not translate.

ADR-0015 also removed the `locale` cookie, and the privacy page says the site stores nothing.
Bringing Spanish back must not bring the cookie back.

## Decision

**The UI is in English and Spanish. Spanish lives under `/es` and English at every other
address; the language of a page is read from its address and from nothing else.**

- A second catalog, `src/ui/i18n/es.ts`, has the shape of `en.ts` and is written in the Spanish
  of Buenos Aires. A test fails when a message is in one catalog and not in the other.
- One set of pages serves both: the address under `/es` is rerouted to the same page, and the
  endpoints under `/api` exist only once.
- A person who arrives from outside the site with a browser that prefers Spanish is sent to the
  Spanish address of the page they asked for. A move inside the site is never redirected, so the
  link to the other language always works. The server tells the two apart by the fetch metadata
  the browser sends, and a browser that sends none is left where it asked to be.
- Every link between pages keeps the language of the page it is on, and the footer links to the
  same page in the other language.
- Each language of a page is a page of its own for a search engine: its own canonical address,
  `hreflang` links to both and to the default, and its own entry in the sitemap.
- Film titles are still never translated, and the site still sets no cookie and stores nothing
  in the browser.
- This supersedes ADR-0015.

## Alternatives considered

| Alternative                                 | Why not                                                                                                  |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| A `locale` cookie, as in ADR-0007           | The site would store something again, and a search engine would see one language at each address         |
| Keep the choice in the browser's storage    | The server cannot read it: the page would load in English and change a moment later, with no Spanish SEO |
| Spanish for everyone                        | Someone who arrives from outside Argentina would first see a language they may not read                  |
| English by default, Spanish chosen by hand  | The people the site is first for would have to find the link before reading anything                     |
| A prefix for each language, `/en` and `/es` | Every address already shared would move; English stays where it was                                      |

## Consequences

- A string is written twice again. The test of the two catalogs keeps them in step, but not the
  quality of the Spanish, which someone has to read.
- A person whose browser prefers Spanish and who picked English is in English while they move
  inside the site, and is sent to Spanish again the next time they arrive from outside: nothing
  remembers the choice, on purpose.
- A profile code link has no language: whoever opens it gets the language of their own browser,
  and the code after the `#` survives the redirect.
- A page added later needs its entry in both catalogs and both languages in the sitemap; the
  tests of the sitemap and of the catalogs fail until it has them.
- A third language means a catalog, a prefix and a line in the sitemap for each page.

## How it is verified

`test/criteria/ac-52-language.test.ts`, `e2e/ac-52-language.spec.ts`,
`test/criteria/ac-59-search-engines.test.ts`, `e2e/ac-59-search-engines.spec.ts` and
`test/adapters/security-headers.test.ts`.
