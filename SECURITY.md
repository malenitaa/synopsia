# Security

How to report a security or privacy problem in synopsia, and what this policy covers.

## Report a problem

Use GitHub's private form:
`https://github.com/malenitaa/synopsia/security/advisories/new`. Do not open a public issue.

Include what happens, how to reproduce it and what data is exposed. We reply within a week.
When the fix ships, the advisory is published with credit to the person who reported it.

**Supported versions:** before 1.0, only the latest.

## What it guarantees

The table fills in as the privacy tests pass.

| Guarantee                                                                                                                                          | Where                                                            | Test                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| The catalog lookup accepts titles, years and the id IMDb gives a film, and nothing else: a rating, a like or a username makes it invalid           | `src/adapters/catalog-api/protocol.ts`                           | `test/criteria/ac-29-stateless-server.test.ts`                                           |
| The browser sends only the title and year of each film to that lookup, and its IMDb id when the export brought it                                  | `src/adapters/catalog-api/http-catalog.ts`                       | `test/adapters/catalog-api.test.ts`, `e2e/ac-01-drop-export.spec.ts`                     |
| The code that answers requests writes nothing to disk and nothing to a log                                                                         | `src/composition.server.ts`, `src/routes/`, the `*-api` adapters | `test/criteria/ac-29-stateless-server.test.ts`                                           |
| An unexpected error is reported with its kind and where in the code it was thrown: never its text, the address asked for or what it was working on | `src/adapters/errors/report.ts`, `src/hooks.server.ts`           | `test/criteria/ac-30-errors-without-data.test.ts`                                        |
| The similar films lookup accepts the catalog id of one film and nothing else                                                                       | `src/adapters/similar-api/answer.ts`                             | `test/adapters/similar-api.test.ts`                                                      |
| A Letterboxd username travels in the body of the request, never in the address, and accepts one username and one page and nothing else             | `src/adapters/letterboxd-public/protocol.ts`                     | `test/adapters/letterboxd-public.test.ts`, `e2e/compare-username-without-script.spec.ts` |
| One caller reads at most a set number of Letterboxd pages in a window, and is forgotten when it ends; an IPv6 caller is counted by its /64         | `src/adapters/letterboxd-public/rate-limit.ts`                   | `test/adapters/letterboxd-public.test.ts`, `test/adapters/rate-limit-caller.test.ts`     |
| Every page carries a content security policy that keeps it to its own origin and out of frames; what is not a page has one that loads nothing      | `vite.config.ts`, `src/hooks.server.ts`, `vercel.json`           | `test/adapters/security-headers.test.ts`, `e2e/security-headers.spec.ts`                 |
| Only JPEG, PNG and WebP images are passed on from TMDB, up to 5 MB, and a request to TMDB gives up after 8 seconds                                 | `src/adapters/tmdb/poster.ts`                                    | `test/worst-case/api-contracts.test.ts`                                                  |
| A redirect of Letterboxd, TMDB or the showtimes source to a host that is not theirs is not followed, so that host receives no request              | `src/adapters/follow.ts`                                         | `test/adapters/follow.test.ts`                                                           |
| A zip only inflates the files of an export the history is read from, and one that would inflate past 50 MB in all is refused                       | `src/adapters/letterboxd-export/read-export.ts`                  | `test/worst-case/letterboxd-export.test.ts`                                              |
| Inside a chosen or dropped folder only the files of the export are read, and no file past 50 MB is read                                            | `src/ui/brought-files.ts`                                        | `test/worst-case/brought-files.test.ts`                                                  |
| The privacy page says what is processed, where, and what is never stored                                                                           | `src/routes/privacy/`                                            | `e2e/ac-31-privacy-page.spec.ts`                                                         |

One answer has no content security policy: the 403 to a form sent from another site. SvelteKit
gives it before our code runs. It is one short sentence, with nothing about anyone.

## What it never does

- **Upload your export.** It is read in the browser.
- **Store your history.** There are no accounts. If finding people with your taste comes,
  it will store only a summary, and only for those who choose to appear.
- **Send ratings to the server.** The server receives titles or ids to look up metadata.
- **Send your profile code to a server.** The link to your profile code carries what you chose
  on the code page, and the code rides after the `#`, which a browser never sends to a server.
  There is no link that shares a result yet.
- **Write titles, usernames or ratings to a log or to error monitoring.** Some ids do reach
  the host's request logs: posters, photos, a film's card and its similar films are asked for
  by the id of the film or person in the address. So those logs can show which films and people
  a comparison displayed, which film the dice picked or a group was offered, and which film
  someone looked up in Similar films.
- **Store anything in your browser.** No cookies, no local storage.

## What it reads from Letterboxd

When you give a username to compare with, the server fetches that profile's public `/films`
pages (film names, years, star ratings and likes), says who it is in its user agent, does nothing
to get around a block, and stores none of it, not even in a cache. The username goes in the body of
the request, so it stays out of the host's logs. To keep anyone from reading Letterboxd at
scale through synopsia, the server counts how many pages each address asks for (an IPv6 address by its /64), and
how many everyone asks for together, in memory, and forgets the count after ten minutes. See [ADR-0018](docs/adr/0018-read-public-letterboxd-profiles.md).
For anyone whose profile is private, or who would rather not be read, exports and profile codes
stay.

## What it reads from Sitedigo

The site does not read Sitedigo: its showtimes come from our own file, described in the next
section. A copy of synopsia run without `SHOWTIMES_SOURCE=own` does: for `/showtimes`, its
server reads the Buenos Aires listings file that Sitedigo publishes, at most every half hour,
says who it is in its user agent, waits five minutes after a failed read before asking again,
and does nothing to get around a block. It
sends nothing about the person who opens the page, and it keeps the file in memory only to
answer the next requests. The file is data: each row is checked before it is shown, and a file
over 16 MB is not read. See [ADR-0021](docs/adr/0021-showtimes-from-sitedigo.md).

## What it reads from the cinemas

A scheduled job, never a visitor, reads the showtimes of the cinema chains four times a day: one
request per page, a second apart, with a user agent that names synopsia and how to reach us, and
no retry. A chain that answers with a block or a challenge is left out, not worked around. The
job looks up in TMDB, by title and year, the films the catalog does not find, and keeps only the
TMDB id. It publishes one file, which the server reads like Sitedigo's and checks row by row; a
link to a cinema's page is kept only if it is to the site of one of the chains. See
[ADR-0023](docs/adr/0023-our-own-showtimes.md).

## What checks that the site is up

Every ten minutes a scheduled workflow of this repository, on a GitHub runner, asks the site
for `/health` and for the home page: two plain GET requests with a user agent that says what
it is, and nothing about anyone. It keeps no answer and prints only a path and a status. When
either fails the run fails, and GitHub notifies the owner of the repository; no other service
watches the site. See `scripts/uptime.sh` and `.github/workflows/uptime.yml`.

## Scope

It counts as a vulnerability:

- **History that leaves the browser** beyond the titles or ids that are needed.
- **A person's data that stays stored** on the server, in logs or in cache.
- **A shared link that lets someone rebuild the history.**
- **Access to another person's saved profile,** once profiles can be saved (not yet).
- **Injection from a file or a page that was read** (an export CSV, a profile code, a TMDB response, the showtimes file)
  that runs code in the page.

Out of scope, because it is visible by design: the result someone chooses to share and what a
profile code carries, which the screen shows before sharing it.
