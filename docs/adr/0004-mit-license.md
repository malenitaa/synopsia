# ADR-0004 · MIT license

**Date:** 2026-11-15 · **Status:** accepted · **Author:** malenitaa

## Context

synopsia will be public. It is a web service: nobody installs it, it is used from the site.
Its value is in the running product and the reference population, not in keeping the code
closed.

## Decision

**MIT, with the copyright under `malenitaa`, the author's GitHub username.**

- No personal data of the person who writes it in `LICENSE`, `package.json` or the docs.
- The license covers the code. The data from TMDB, MovieLens and the showtimes still belongs
  to its owners and is not versioned in the repo; the README says so.

## Alternatives considered

| Alternative | Why not                                                                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AGPL-3.0    | Forces publishing the code of a clone served over the network. It makes sense if the fear is a closed clone; today it is not, and it scares away anyone who wants to reuse the model |
| Apache-2.0  | Its advantage, the patent grant and the notice of changes, weighs little in a small web app                                                                                          |
| No license  | Nobody could reuse even the export parser, which is useful for other projects                                                                                                        |

## Consequences

- Anyone can copy it, even closed. If that stops being fine, the change to AGPL is easy while
  there is a single author: after that it needs everyone's agreement (`git shortlog -sne`).

## How it is verified

`gh api repos/{owner}/{repo}/license --jq .license.spdx_id` returns `MIT` and
`package.json` says `"license": "MIT"`.
