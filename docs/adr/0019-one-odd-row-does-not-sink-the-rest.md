# ADR-0019 · One odd row does not sink the rest

**Date:** 2026-12-07 · **Status:** accepted · **Author:** malenitaa (proposed in the December review)

## Context

Data from outside reaches synopsia through several doors: the export a person brings, the
profile code a friend sends, a public Letterboxd page, the catalog lookup. Each door checked
its input, but the checks did not agree with each other, and most of them refused a whole
batch for one row. A worst-case review found what that meant for a person:

- one film with a 301-character title, or a year written as 0999, made a code that the
  person it was sent to could not open, and made the catalog lookup of the whole history fail;
- one `rated-11` class or a film called "Something (0000)" on a Letterboxd page made the whole
  profile "unreadable";
- an export row without a Letterboxd URI shared its key with every other such row, so the
  films after the first were dropped without a word;
- a film listed twice, by a profile that shifted while it was read or by a code, was counted
  twice, and a count of films could go below zero.

## Decision

**Each door keeps its limits, but what synopsia itself sends through a door is brought within
them first, and a row that cannot be read loses the part that is wrong, not the batch.**

- A code carries titles cut at 300 characters and no year before 1000, the limits the person
  opening it applies. A film listed twice in a code counts once.
- The catalog lookup sends titles cut at 300 characters and no year outside 1000 to 9999. Such
  a film simply finds no match and is listed as not recognized.
- A Letterboxd page: a rating class outside `rated-1` to `rated-10` leaves the film unrated; a
  year before 1000 stays in the name; a rating is looked for only inside the film's own list
  item; entities are decoded in one pass, and one past Unicode is left as text. A film on two
  pages of a profile counts once.
- An export row without a URI is keyed by its title and year.
- Counts compare films, not rows.
- A code is found anywhere in what was pasted, so one wrapped in quotes, backticks or a final
  period by a chat still opens. Its scale has to be its source's: 0.5 to 5 for Letterboxd,
  1 to 10 for IMDb.

## Alternatives considered

| Option                                        | Why not                                                                                                  |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Raise the limits until nothing real hits them | A limit on what comes from outside is a guard; the bug was that synopsia's own output did not respect it |
| Refuse at the first door (the export) instead | A person with one odd film would lose their whole import for it                                          |

## Consequences

- A code of more than 50,000 films is still refused whole. No Letterboxd history comes near
  it, and such a code would be far past what a chat carries.
- A cut title or a dropped year can make one film unrecognized. It shows in the list of films
  not recognized, as any other.

## How it is verified

`test/worst-case/` (profile code, export, Letterboxd page and profile, catalog lookup,
comparison), next to the tests of each criterion.
