# ADR-0014 · Visual direction: Grindhouse

**Date:** 2026-11-21 · **Status:** superseded by ADR-0016 · **Author:** malenitaa

Superseded by [ADR-0016](0016-visual-direction-box-office.md).

## Context

The site had no design: every page was the browser's default styles. The tone asked for is
social, indie and maximalist, for people aged 20 to 35, and the compatibility number has to
work as an image for stories.

Seven directions were sketched on the same content, each with a landing on a desktop and on a
phone: three from the first brief, three from a site the author liked for its collage of huge
words, stickers and a tilted band, and one from two quieter references. The author chose the
one called Grindhouse.

## Decision

**The site looks like a B-movie poster: warm grey paper with grain, one loud orange, yellow
for what matters most, a condensed display face and a typewriter for reading.**

- **Typefaces:** League Gothic for titles and numbers, IBM Plex Mono for reading. Both are
  under the SIL Open Font License and are served by the site itself, from the `@fontsource`
  packages. No page asks another host for anything.
- **Colours:** paper `#d8d2c4`, ink `#121212`, orange `#ff4b14`, yellow `#ffd21f`, card
  `#fbf7ee`. An orange wash from two corners and a grain over everything.
- **The landing is a collage:** two huge words with their outline echo, a yellow sticker with
  an example number, two receipts and a tilted band. On a phone the same pieces come one under
  the other.
- **The tool pages are calmer:** same typefaces and colours, one column, results as receipts.
  The number that matters on a page is a yellow sticker, slightly crooked.
- **The styles live in `src/ui/styles/`** and select by element, so a new page looks right
  without classes. Classes are for the few pieces with a shape of their own.

## Alternatives considered

| Alternative                              | Why not                                                              |
| ---------------------------------------- | -------------------------------------------------------------------- |
| Ticket stub, Video club, Programme notes | Liked, and kept as sketches; less wild than what the author wanted   |
| Matinée, Medianoche (the same collage)   | Same structure in other colours and typefaces; the author chose this |
| Quiet index                              | The calmest; it does not have the maximalist tone                    |
| Typefaces from a font service            | Every visit would tell a third party the visitor's address           |

## Consequences

- **Two more dependencies,** the two typeface packages. They ship to the browser as font
  files, not as code.
- **The numbers on the landing are an example,** written in the page and labelled as one. They
  are not yet computed by the model from example profiles.
- **The collage does not move.** The reference it comes from scrolls sideways and plays video;
  how much motion the site gets is still to be decided.
- **The story card is not designed yet.** It comes with sharing a result.

## How it is verified

`test/criteria/ac-32-design-rules.test.ts`: no forbidden typeface, icon set, emoji or em dash,
no radial or glass effects, and the typefaces come from the site. `e2e/ac-34-mobile-first.spec.ts`:
no horizontal scroll at 375 px through the whole flow, and nothing asked of another host.
