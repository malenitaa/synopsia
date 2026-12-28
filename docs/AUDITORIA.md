# Security and privacy review · synopsia

**Date:** 2026-12-07 · **Version reviewed:** commit `923f806` (main after the merges of
2026-12-07; the project does not version yet) · **Scope:** the whole web app (`src/`), its
endpoints, the parsing of everything that comes from outside, headers, dependencies and the
git history. The offline scripts (`scripts/`) were not reviewed line by line.

**What this is and is not.** A technical self-assessment: an independent review of the code
by an agent that did not write it, a second agent that tried to break it with worst-case
data, automatic checks and manual tests. It is **not** a certification nor an audit by an
accredited third party.

## Summary

| Severity | Found | Fixed                          | Accepted       | Open               |
| -------- | ----- | ------------------------------ | -------------- | ------------------ |
| Critical | 0     | —                              | —              | —                  |
| High     | 0     | —                              | —              | —                  |
| Medium   | 4     | M1, M4 in part                 | —              | M2, M3, M4 in part |
| Low      | 7     | L1, L2, L3 in part, L5, L6, L7 | L3 in part, L4 | —                  |

The worst-case review found 17 bugs where data from outside could lose films, refuse a whole
profile or count wrong, plus 6 behaviors to decide. All are fixed or decided, grouped in
ADR-0019 and ADR-0020, each with its test in `test/worst-case/`:

| Where                       | Bugs                                                                                                                                                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Letterboxd page and profile | a rating class out of range or a year 0000 refused the page; a rating further down the page was taken for the last film's; an entity past Unicode threw; an entity was decoded twice; a film on two pages counted twice |
| Export                      | rows without a URI after the first were dropped; a zip could inflate without limit                                                                                                                                      |
| Profile code                | a 301-character title, a year 0999 or more than 50,000 films made a code its receiver could not open (the last one accepted); a film listed twice was kept twice                                                        |
| Catalog lookup              | one long title or year 0999 failed the lookup of the whole history                                                                                                                                                      |
| TMDB                        | an SVG was passed on from our origin; requests had no timeout                                                                                                                                                           |
| Comparison                  | a film listed twice made a count negative                                                                                                                                                                               |

Decided: a code's scale must be its source's, a wrapped code opens, hexadecimal entities are
decoded, and an answer from another host after a redirect is not read (redirects within
`letterboxd.com` are followed).

Automatic checks, output as run:

```
$ npm audit --omit=dev
found 0 vulnerabilities

$ npm audit            # after npm audit fix
tar  <=8.0.1
Severity: high
… (node-tar advisories, through @sveltejs/adapter-vercel > @vercel/nft > @mapbox/node-pre-gyp)
1 high severity vulnerability

$ gitleaks git --redact --no-banner .
INF 105 commits scanned.
INF no leaks found
```

The history holds no secret: `TMDB_TOKEN=` appears only empty in `.env.example`, and the
local Vercel settings, the internal notes, `data/`, `build/` and `.env` are ignored.

What the audit of [PR #126](https://github.com/malenitaa/synopsia/pull/126) fixed holds (it
moved the Letterboxd read from a cached GET with the username in the address to a limited
POST): the old `GET /api/letterboxd/[username]` route is gone
from `main`, a page request is exactly `{ username, page }` with a page from 1 to 20, the
answer is not cached, the content security policy is sent on rendered pages, and a
cross-site form POST gets a 403.

## Findings

### [M1] The username form put the username in the address when sent before the page script ran

**Where:** `src/routes/compare/+page.svelte` · **Status:** fixed
**Evidence:** the forms had no `method`; sent before hydration, the browser did
`GET /compare?username=…`.
**Risk:** the username in the host's request logs, next to the address of who asked.
**Fix:** the forms are sent by POST; before the script runs the framework answers 405 and
nothing is read. · **Test:** `e2e/compare-username-without-script.spec.ts` (fails without the fix).

### [M2] The ids of the films and people a comparison shows go in the address of image requests

**Where:** `src/adapters/film-api/protocol.ts`, used by `src/ui/PersonPhoto.svelte`,
`src/ui/PosterSticker.svelte`, `src/ui/FilmTicket.svelte` · **Status:** open, a decision
**Evidence:** `GET /api/films/Q…/poster` and `GET /api/people/Q…/photo`, while
`/api/labels` takes its ids in the body precisely so they stay out of the logs.
**Risk:** the host's request logs hold, by address and time, which films two people agree or
clash on and which directors are someone's favorites.
**Fix (to decide):** ask for the images by POST, losing the CDN cache, or say it on the
privacy page and in this file.

### [M3] Old Vercel deployments may still serve the GET route PR #126 removed

**Where:** the deployments made between commit `28af0f9` (the GET route was added) and
`c4c7be8` (it was removed), and any branch still based on that window · **Status:** open,
outside the code; only the owner of the Vercel project can check it
**Risk:** an unlimited, cached Letterboxd reader on an old deployment URL.
**Fix:** check Deployment Protection on preview deployments, delete the deployments of that
window and close or rebase the old branches.

### [M4] The Letterboxd page limit did not hold against address rotation

**Where:** `src/adapters/letterboxd-public/rate-limit.ts` · **Status:** partly fixed
**Fixed:** an IPv6 caller is counted by its /64; for the Node server behind a proxy,
`.env.example` documents `ADDRESS_HEADER` and `XFF_DEPTH`. · **Test:** `test/adapters/rate-limit-caller.test.ts`
Everyone together has a cap too, which changing address does not get around. · **Test:**
`test/worst-case/letterboxd-public.test.ts`
**Open:** both counts live in one instance's memory. A limit at the edge of the host (the Vercel
firewall's rate limiting) is the one that holds across instances.

### [L1] The TMDB image proxy passed on any `image/*`, with no size limit

**Status:** fixed · only JPEG, PNG and WebP up to 5 MB, with
`content-security-policy: default-src 'none'; sandbox`. · **Test:**
`test/worst-case/api-contracts.test.ts`

### [L2] Requests to TMDB had no timeout

**Status:** fixed · 8 seconds. · **Test:** `test/worst-case/api-contracts.test.ts`

### [L3] Zip bombs and huge folders in the browser

**Status:** zip fixed, folder accepted · only the CSVs of an export are inflated, and one past
50 MB refuses the zip. · **Test:** `test/worst-case/letterboxd-export.test.ts`

### [L4] `npm audit` flags `tar` (high) and `minimatch` (low) in development dependencies

**Status:** `minimatch` fixed with `npm audit fix`; `tar` accepted.

### [L5] No HSTS

**Status:** fixed · every answer asks for HTTPS for a year. · **Test:**
`test/adapters/security-headers.test.ts`

### [L6] `.env.example` declared `ERRORS_DSN`, which nothing reads

**Status:** fixed · removed.

### [L7] Titles read from Letterboxd had no length limit

**Status:** fixed · a title past the catalog's limit is cut before the lookup, so one title
can no longer fail the lookup of a whole history (ADR-0019). · **Test:**
`test/worst-case/api-contracts.test.ts`

## Accepted with a reason

| #   | What                                                        | Why it is accepted                                                                                                                                                    | Reviewed again                                        |
| --- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| L3  | A huge folder dropped on the page is read whole into memory | Only the person who drops it is affected, nothing is lost, and the zip, the common case, is capped                                                                    | If someone reports a hung tab                         |
| L4  | `tar` ≤ 8.0.1 through `@vercel/nft`                         | Development only: it runs in the build, never on the server, and does not extract archives from outside. The fix is a major version under a dependency of the adapter | When `@sveltejs/adapter-vercel` updates `@vercel/nft` |
| —   | A profile code of more than 50,000 films is refused whole   | No Letterboxd history comes near it, and such a code is far past what a chat carries                                                                                  | —                                                     |

## Not reviewed

- The real Vercel setup: Deployment Protection, old deployments still live, log retention and
  drains, whether `x-forwarded-for` is overwritten, inbound IPv6, the platform's HSTS.
- Requests against the real Letterboxd and TMDB.
- `scripts/build-*.ts`, which run offline against Wikidata and MovieLens.
- The license conditions of MovieLens for a public repository.
- The pages other than `/compare` line by line: they were searched for unsafe sinks only.
