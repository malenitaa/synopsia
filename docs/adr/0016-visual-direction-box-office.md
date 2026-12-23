# ADR-0016 · Visual direction: Box office

**Date:** 2026-11-21 · **Status:** accepted · **Author:** malenitaa

## Context

The Grindhouse look of ADR-0014 went live and, seen on the real site, read as static and its
colours as sober. The author asked for a page that reacts to the person, with a few pieces
that move and not all of them, and pointed at a ticket that tears and at punched edges.

Five directions were sketched on the same home page: a ticket that tears, a hand of sticker
cards, a punch card, the ticket in sticker colours, and the ticket with one ticket per tool
in a stack. The author chose the last one.

## Decision

**The site looks like a box office: a flat cobalt ground, cream tickets with hard navy
shadows, yellow for what matters most, a slab face for titles and a typewriter for reading.**

- **Typefaces:** Alfa Slab One for titles and numbers, DM Mono for reading. Both are under
  the SIL Open Font License and are served by the site itself, from the `@fontsource`
  packages. No page asks another host for anything.
- **Colours:** ground `#2438e0`, cream `#fff3d6`, ink `#121212`, navy `#121a66`, yellow
  `#ffd23f`, tomato `#ff4a2b`. Text on the ground is cream; text on a ticket is ink. No grain
  and no gradient wash.
- **The landing is a stack of tickets, one per tool.** Each tool keeps one colour, behind or
  on top. Picking a ticket brings it to the front and changes the line of the page. The stub
  of the front ticket tears when it is pressed or dragged off, and shows an example or a fact
  about the tool, with the way in. Pressed again, or dropped back near its place, it goes
  back on. It first tore under the mouse; the author found a press or a pull better.
- **One piece moves by the person's hand, the rest stays still.** With reduced motion asked
  for, nothing animates and the tear is instant.
- **The tool pages keep their structure:** one column, results on paper, the number that
  matters as a yellow sticker.
- This supersedes ADR-0014.

## Alternatives considered

| Alternative                        | Why not                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------ |
| A single ticket with a tear button | The author wanted the tear under the mouse, and the other tools in reach |
| A hand of sticker cards            | Liked for its colours; it loses the idea of cinema                       |
| A punch card                       | Only its being interactive was liked, and the ticket already gives that  |
| The ticket in sticker colours      | The author preferred the typeface and the ticket of the cobalt one       |

## Consequences

- **The typeface packages change:** two leave and two come.
- **A slab is wide.** Titles are smaller than before and break a long word before it pushes
  the page sideways.
- **What is under each stub is written in the page,** an example or a fact about the tool. It
  is not computed by the model. The examples are labelled "Result" and "Prediction" without
  saying they are examples: the author preferred a cleaner ticket, knowing a first visitor may
  read them as their own.
- **The lines of four tickets are new copy,** not yet reviewed by the author one by one.
- **A ticket behind is picked by its top edge.** With a keyboard every ticket is a button.
- **No band under the stack.** A running band first went under it; on 2026-12-20 the author
  took it out, because it only repeated the tagline and the intro.

## How it is verified

`test/criteria/ac-32-design-rules.test.ts`: the typefaces come from the site, and no
forbidden typeface, icon set, emoji, em dash, radial or glass effect.
`e2e/ac-55-home.spec.ts`: the line of the front ticket, picking another ticket and tearing
the stub. `e2e/ac-34-mobile-first.spec.ts`: no horizontal scroll at 375 px.
