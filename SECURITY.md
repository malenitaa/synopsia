# Security

How to report a security or privacy problem in synopsia, and what this policy covers.

## Report a problem

Use GitHub's private form:
`https://github.com/malenitaa/afinidad/security/advisories/new`. Do not open a public issue.

Include what happens, how to reproduce it and what data is exposed. We reply within a week.
When the fix ships, the advisory is published with credit to the person who reported it.

**Supported versions:** before 1.0, only the latest.

## What it guarantees

The table fills in as the privacy tests pass.

| Guarantee                                                                                                                                          | Where                                                            | Test                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------ |
| The catalog lookup accepts titles and years and nothing else: a request that carries a rating, a like or a username is rejected                    | `src/adapters/catalog-api/protocol.ts`                           | `test/criteria/ac-29-stateless-server.test.ts`                           |
| The browser sends only the title and year of each film to that lookup                                                                              | `src/adapters/catalog-api/http-catalog.ts`                       | `test/adapters/catalog-api.test.ts`, `e2e/ac-01-drop-export.spec.ts`     |
| The code that answers requests writes nothing to disk and nothing to a log                                                                         | `src/composition.server.ts`, `src/routes/`, the `*-api` adapters | `test/criteria/ac-29-stateless-server.test.ts`                           |
| An unexpected error is reported with its kind and where in the code it was thrown: never its text, the address asked for or what it was working on | `src/adapters/errors/report.ts`, `src/hooks.server.ts`           | `test/criteria/ac-30-errors-without-data.test.ts`                        |
| The similar films lookup accepts the catalog id of one film and nothing else                                                                       | `src/adapters/similar-api/answer.ts`                             | `test/adapters/similar-api.test.ts`                                      |
| A Letterboxd username travels in the body of the request, never in the address, and accepts one username and one page and nothing else             | `src/adapters/letterboxd-public/protocol.ts`                     | `test/adapters/letterboxd-public.test.ts`                                |
| One caller reads at most a set number of Letterboxd pages in a window                                                                              | `src/adapters/letterboxd-public/rate-limit.ts`                   | `test/adapters/letterboxd-public.test.ts`                                |
| Every answer carries a content security policy and headers that keep it to its own origin and out of frames                                        | `vite.config.ts`, `src/hooks.server.ts`                          | `test/adapters/security-headers.test.ts`, `e2e/security-headers.spec.ts` |
| The privacy page says what is processed, where, and what is never stored                                                                           | `src/routes/privacy/`                                            | `e2e/ac-31-privacy-page.spec.ts`                                         |

## What it never does

- **Upload your export.** It is read in the browser.
- **Store your history,** neither in the stages without accounts nor in the one for finding
  similar people.
- **Send ratings to the server.** The server receives titles or ids to look up metadata.
- **Put your history in the share link.** The link carries the result.
- **Write titles, usernames or ratings to a log or to error monitoring.**
- **Store anything in your browser.** No cookies, no local storage.

## What it reads from Letterboxd

When you give a username to compare with, the server fetches that profile's public `/films`
pages (film names, years and star ratings), says who it is in the request, does nothing to get
around a block, and stores none of it, not even in a cache. The username goes in the body of
the request, so it stays out of the host's logs. To keep anyone from reading Letterboxd at
scale through synopsia, the server counts how many pages each address asks for, in memory, and
forgets the count after ten minutes. See [ADR-0016](docs/adr/0016-read-public-letterboxd-profiles.md).
For anyone whose profile is private, or who would rather not be read, exports and profile codes
stay.

## Scope

It counts as a vulnerability:

- **History that leaves the browser** beyond the titles or ids that are needed.
- **A person's data that stays stored** on the server, in logs or in cache.
- **A shared link that lets someone rebuild the history.**
- **Access to another person's saved profiles** (stage 3).
- **Injection from a file or a page that was read** (an export CSV, a profile code, a TMDB response)
  that runs code in the page.

Out of scope, because it is visible by design: the result someone chooses to share and what a
profile code carries, which the screen shows before sharing it.
