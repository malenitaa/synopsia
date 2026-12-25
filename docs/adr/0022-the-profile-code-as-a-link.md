# ADR-0022 · The profile code also travels as a link

**Date:** 2026-12-07 · **Status:** accepted · **Author:** malenitaa

## Context

A profile code carries the history itself, so it is long: about 7,400 characters for 300 watched
films and 31,500 for 1,500. People see that length when they copy it into a chat, and it reads
as too much to send.

Making it short was looked at and set aside for now. A code that still carries the whole history
has a floor of about 3,200 characters for 1,500 watched films and 400 on the watchlist, whatever
the encoding. A code shorter than that is a pointer, and what it points to has to be stored
somewhere, which synopsia does not do. And nothing may be dropped or rounded to shorten a code:
a comparison made from a code has to be the one made from the export.

## Decision

The same code, unchanged, is also offered as a link: `/compare#code=…`. Whoever opens it lands
on the comparison with the other person's code already in.

- The code goes after the `#`. A browser does not send that part of an address, so the code
  still never reaches the server or its logs.
- The page opens the code once and takes it out of the address, so it does not stay in the
  browser's history and is not copied along by mistake.
- The link is offered only for a code that carries the history with ratings, because the
  comparison needs it. A code with only the watchlist goes as text or as a file, to Pick as a
  group. (Changed on 2026-12-25: the link was offered for both, and the comparison refused the
  second one.)
- The code as text and as a file stay, for a chat that cuts a long link.

## Alternatives

| Option                                            | Why not                                                                                                                                |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| A shorter code with catalog ids instead of titles | Still thousands of characters, and it needs the catalog to open; worth doing only with a proof that every history comes back identical |
| A short name stored on the server                 | Needs storage, an edit key and a rule for names; a separate decision                                                                   |
| The code in the query string                      | It would reach the server and the host's logs                                                                                          |

## Consequences

- "The share link carries the result, not your history" stays true of the link that shares a
  result. The link to a code is a second kind of link, made on purpose on the code page, and
  SECURITY.md says so.
- Whether every chat carries a link this long is not verified; the file is the fallback.
