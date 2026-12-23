# ADR-0015 · The UI is in English only

**Date:** 2026-11-21 · **Status:** superseded by ADR-0025 · **Author:** malenitaa

## Context

ADR-0007 shipped the UI in English and Spanish with an EN/ES switch. Every string had to be
written twice, every test of a message checked both catalogs, and the language of a visit was
picked on the server and remembered in a `locale` cookie. With one person maintaining the
site, that is a lot to keep in step for each new screen.

## Decision

**The UI is in English only. The Spanish catalog, the EN/ES switch, the reading of
`Accept-Language` and the `locale` cookie are removed.**

- UI strings still never go inline in a component: they live in `src/ui/i18n/en.ts`.
- Film titles are still never translated (`translate="no"`).
- The site sets no cookie at all.
- This supersedes the Spanish UI part of ADR-0007. The rest of ADR-0007 stands.

## Alternatives considered

| Alternative                             | Why not                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------- |
| Keep both catalogs                      | Twice the text to write and review for every change                             |
| Keep Spanish only for the main screens  | A site that changes language halfway through a flow is worse than one language  |
| Generate the Spanish catalog by machine | It still has to be reviewed to keep the voseo and the tone, so the cost remains |

## Consequences

- A person who reads only Spanish depends on their browser's translator, and the in-app
  browsers of Instagram and WhatsApp do not translate. The shareable image is in English.
- A string is written once.
- Bringing a language back means a catalog with the shape of `en.ts` and a way to choose it.

## How it is verified

`test/criteria/ac-52-language.test.ts` and `e2e/ac-52-language.spec.ts`.
