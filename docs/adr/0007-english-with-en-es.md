# ADR-0007 · English in the repo, EN/ES switch in the UI

**Date:** 2026-11-15 · **Status:** accepted, Spanish UI part superseded by ADR-0015 · **Author:** malenitaa

The part of this decision about a Spanish UI and its EN/ES switch is superseded by
[ADR-0015](0015-english-only-ui.md). Everything in the repo being in English stands.

## Context

The audience includes people coming from Toolboxd (letterboxd.tools), which is international
and shuts down on 2026-11-20, plus Buenos Aires filmgoers. ADR-0005 had chosen Rioplatense
Spanish for everything: code, comments, commits and docs.

## Decision

**Everything in the repo is in English: code, comments, tests, docs, commit messages and
issues. The web UI ships in English and Spanish with its own EN/ES switch.**

- Every UI string lives in a typed catalog per language (`src/ui/i18n/en.ts`,
  `src/ui/i18n/es.ts`). The Spanish catalog uses Rioplatense voseo.
- The first visit picks the language from the browser (`Accept-Language`). An explicit choice
  is remembered in a `locale` cookie.
- Film titles are never translated (`translate="no"`).
- This supersedes the language part of ADR-0005. The rest of ADR-0005 stands.

## Alternatives considered

| Alternative                                          | Why not                                                                                                                                                                                                 |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Spanish only                                         | Shuts out the international audience                                                                                                                                                                    |
| English UI plus the browser's translator for Spanish | The in-app browsers of Instagram and WhatsApp do not translate, the shareable image would stay in English, the Spanish comes out neutral instead of voseo, and film titles get translated unless marked |
| English UI with Spanish code and docs                | Two languages in one repo                                                                                                                                                                               |

## Consequences

- Every UI string is written twice.
- A type check fails the build if the Spanish catalog misses a key.
- Existing commits stay in Spanish.
- The internal notes in `docs/interno/` stay in Spanish.

## How it is verified

`test/criteria/ac-52-language.test.ts`.
