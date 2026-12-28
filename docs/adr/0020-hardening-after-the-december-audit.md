# ADR-0020 · Hardening after the December audit

**Date:** 2026-12-07 · **Status:** accepted · **Author:** malenitaa (proposed in the December review)

## Context

A security review of the code after the merges of 2026-12-07 found no critical or high
issue. It found places where what comes from outside was trusted a little more than it should
be: the images passed on from TMDB, the time a TMDB request may take, the size of a zip, the
redirects of a Letterboxd page, the address the page limit counts, and the username form when
the page script has not run.

## Decision

- **Images:** only `image/jpeg`, `image/png` and `image/webp` are passed on from TMDB, up to
  5 MB, with `content-security-policy: default-src 'none'; sandbox` on the answer. An SVG
  served from our own origin could carry script.
- **Timeouts:** every request to TMDB gives up after 8 seconds.
- **Zip:** only the CSVs of an export are inflated, and one that would inflate past 50 MB
  refuses the zip.
- **Redirects:** a Letterboxd page may redirect within `letterboxd.com`; an answer from any
  other host is not read. Since 2026-12-27 no other host is even asked, and the same holds for
  TMDB and the showtimes source. The hosts GitHub serves the files of a release from are in
  `src/adapters/cinemas/own-file.ts`: if GitHub changes them, the showtimes stop until the new one
  is added.
- **Page limit:** an IPv6 caller is counted by its /64, which one subscriber usually holds
  whole. For the Node server behind a reverse proxy, `ADDRESS_HEADER` and `XFF_DEPTH` say
  where the address is; `.env.example` gives the values. Vercel needs neither.
- **Username form:** it is sent by POST, so before the page script runs it never puts the
  username in the address. Sent then, it gets the framework's answer that the page takes no
  form, and nothing is read.
- **HSTS:** every answer asks the browser to come back only over HTTPS for a year.
- **File recognition** reads only the first 64 KB of a file to tell what it is.

## Alternatives considered

| Option                                            | Why not                                                         |
| ------------------------------------------------- | --------------------------------------------------------------- |
| Hide the username form until the page script runs | The field would appear late and push the page down              |
| Refuse redirects to Letterboxd itself too         | A renamed profile or a trailing slash redirects within the site |

## Consequences

- The page limit still lives in the memory of one instance: it slows a scraper rather than
  stopping one. A limit at the edge of the host is still the one that would hold.
- A TMDB image in another format shows no poster.

## How it is verified

`test/worst-case/api-contracts.test.ts` (image type and timeout),
`test/worst-case/letterboxd-export.test.ts` (zip), `test/worst-case/letterboxd-public.test.ts`
(redirects), `test/adapters/rate-limit-caller.test.ts`, `test/adapters/security-headers.test.ts`
and `e2e/compare-username-without-script.spec.ts`.
