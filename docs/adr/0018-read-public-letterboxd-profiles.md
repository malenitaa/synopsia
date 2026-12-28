# ADR-0018 · synopsia reads public Letterboxd profiles, by the person's request

**Date:** 2026-11-21 · **Status:** accepted, replaces ADR-0006 · **Author:** malenitaa

Numbered 0016 until 2026-12-07, when it took 0018: 0016 was already the box office look.

## Context

ADR-0006 decided that synopsia only uses what each person brings: their export or their
profile code. It never read Letterboxd. The reason was Letterboxd's terms of use, clause 6.11,
which prohibit "any robot, spider, scraper" without authorization.

That decision holds the product back from the thing people most ask for: comparing with
someone who has not sent their export. You cannot ask a friend, let alone a filmmaker, to
export their data before you can compare. Several similar sites do it by reading the public
profile from a username; a feasibility check confirmed that a public `/{user}/films/` page
answers with the film name, year and star rating of every film, over several pages.

## Decision

**synopsia reads the public `/{user}/films/` pages of a Letterboxd profile when a person gives
a username to compare with. The server reads one public /films page at a time; the browser asks for
each page and assembles them into a history, the same shape an export gives. Reading page by
page keeps any one request small, within a host's time limit, and gentle on Letterboxd.**

- This is against Letterboxd's clause 6.11, and the project owner accepts that, aware that the
  site can be blocked or asked to stop at any time. It is the owner's call on her own project,
  taken with the risk in view, not a thing slipped past the earlier decision.
- Only public data is read, and only what a comparison needs: the film name, year and rating.
  No reviews, no diary text, no account.
- The read says who it is and why in its `User-Agent`, and does nothing to get around a block:
  no proxies, no fake browser, no retries to dodge a refusal. If Letterboxd refuses, the read
  fails and the person is told.
- A read pulls at most 20 pages (about 1,400 films), one at a time, so one comparison cannot
  pull an unbounded profile.
- The browser asks for each page with a POST that carries the username in its body, so the
  username stays out of the address and of the host's request logs. The answer is not kept in
  a shared cache: a CDN that kept it would store the person's films, and would tell anyone who
  asks whether that profile was looked up in the last hour.
- One caller reads at most 100 pages in ten minutes, counted by address in the server's memory,
  so the endpoint cannot be used to read Letterboxd at scale through synopsia. The count lives
  in one server instance; a rate limit at the edge of the host is the one that holds across
  instances.
- Everyone together reads at most 600 pages in ten minutes from one instance, so changing address
  does not get around the limit. The cost is that someone who uses it all up leaves the others
  without reading a username until the ten minutes end; exports and profile codes keep working.
- A page over 5 MB is not read: a real one lists 72 films and is far smaller.
- A username that is not a Letterboxd username is refused before any request, so nothing else
  can ride in the URL.
- The server still stores and logs nothing: not the username, not the films. The only thing it
  keeps is the page count of each address, for ten minutes.

## What this changes from ADR-0006

- The `letterboxd-public` adapter, retired in 0006, comes back, as `src/adapters/letterboxd-public/`.
- The privacy page and `SECURITY.md` no longer say "the server never reads Letterboxd". They
  say it reads the public profile you ask it to.
- Exports and profile codes stay: they are still the only way to compare without the other
  person's profile being read, and the only way for a private profile.

## Alternatives considered

| Alternative                                     | Why not                                                                     |
| ----------------------------------------------- | --------------------------------------------------------------------------- |
| Keep exports only (ADR-0006)                    | The owner decided the feature is worth the risk                             |
| Ask Letterboxd for permission first             | Still worth doing; the owner chose not to wait on an answer likely to be no |
| Dodge blocks with proxies or a headless browser | Deliberate evasion; refused. An honest read that gets blocked is the answer |
| Read from the Letterboxd API                    | Its API needs an approved application, which the new terms make unlikely    |

## Consequences

- **The site now reads a third party's site, against its terms.** It can be blocked or receive
  a complaint. Reading is server side, so a block lands on the server's address.
- **It reads data about people who did not choose synopsia.** Only their already-public film
  list, only when someone asks to compare with it. The privacy page says so.
- **It is brittle.** The read parses Letterboxd's HTML; if that markup changes, it breaks until
  the parser is updated.
- **Whether it works from the production host is not settled by this ADR.** The feasibility
  check ran from a laptop. A serverless function's address may be blocked where a laptop is
  not; the preview deployment of the pull request is where that is seen.

## How it is verified

`test/adapters/letterboxd-public.test.ts` parses synthetic pages, reads a whole profile through
a fake page-getter, fetches one page server side through a fake fetch, and reads a page back
over HTTP: the title, year and rating; the pager; a username that is refused before any
request; no such profile, one that cannot be reached, one with no films; the page cap; and a
bad answer. The real read is checked by hand against the preview deployment
(`/api/letterboxd/{username}?page=1`).
