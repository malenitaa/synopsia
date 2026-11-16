# ADR-0005 · What goes in the repo and in which language

**Date:** 2026-11-15 · **Status:** accepted, language part superseded by ADR-0007 · **Author:** malenitaa

## Context

The repo starts private and is published later. What is versioned today stays in the history
when it opens, so the layout is decided now and not at publication time.

## Decision

**The versioned tree has only code, usage docs and contribution docs. Everything internal
(spec, handoff, plans, session notes) lives in `docs/interno/`, which git ignores. Everything
is in Rioplatense Spanish: code, comments, commits and docs.**

The language part of this decision is superseded by
[ADR-0007](0007-english-with-en-es.md).

- Root: `README.md`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`,
  `AGENTS.md` and `CLAUDE.md` (one line, `@AGENTS.md`).
- `docs/`: docs for people who use or contribute (`methodology.md`, `adr/`).
- `scripts/public-tree.sh` runs in CI and fails on a versioned file outside the allowed list.
  Adding a file type is deliberate, in the same PR.
- No versioned file carries a real name, an email or a person's data. Commits are signed with
  the GitHub username and its `noreply` email. No co-author lines.
- The acceptance criteria live in the internal spec and, for the team, in the issues: each
  `feature` issue carries its full criterion.

## Alternatives considered

| Alternative                                      | Why not                                                       |
| ------------------------------------------------ | ------------------------------------------------------------- |
| `SPEC.md` and `HANDOFF.md` versioned at the root | They stay in the public history when the repo opens           |
| English in the code                              | The product, the people who use it and the team speak Spanish |

## Consequences

- `docs/interno/` has no backup in git. If the team needs to share it, it becomes a separate
  private repo cloned into that folder.
- The code no longer uses Spanish identifiers: see ADR-0007.

## How it is verified

`bash scripts/public-tree.sh` exits with 0. `git check-ignore docs/interno/SPEC.md` shows it
as ignored.
