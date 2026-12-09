# Contributing to synopsia

Thanks for joining. For anything bigger than a fix, open or take an issue first so we agree on
the approach. Issues labelled `ready` can be started right away.

## Set up the environment

You need Node 24 and npm 11.

```sh
git clone https://github.com/malenitaa/synopsia.git && cd synopsia
npm ci
npm test
```

To see the web app:

```sh
npm run dev
```

For the end-to-end tests, once: `npx playwright install chromium`.

[AGENTS.md](AGENTS.md) has the structure and the conventions; the agents that work in the repo
read it too.

## Pull requests

- One issue, one PR, less than a day. The PR says `Closes #N`.
- One branch per PR, prefixed with the type: `feat/letterboxd-export`, `fix/imdb-scale`.
- `npm test` and `npm run lint` green.
- Title as a conventional commit with a scope: `feat(model): …`, `fix(import): …`, `docs: …`.
  It becomes the squash message.
- Everything in English: code, comments, commit messages and docs. UI strings go in the
  catalogs, `src/ui/i18n/en.ts` and `src/ui/i18n/es.ts`, in both.
- Anything visible to the people who use synopsia adds a line to `CHANGELOG.md` under
  `Unreleased`.
- Do not bump the version: the release does that.

## What goes in this repo

Code, usage docs and contribution docs. Design notes, research, plans, reviews and agent notes
stay out. The public tree check fails on a file outside the list in `scripts/public-tree.sh`;
a new file type is added to the list in the same PR, with the reason. No real data about
people, not in fixtures either.

## CI

Everything is in `.github/workflows/`. Actions are pinned by commit and Dependabot moves them.

| Workflow | Job      | When                        | What it checks                                                                          |
| -------- | -------- | --------------------------- | --------------------------------------------------------------------------------------- |
| `ci`     | `checks` | push to main and every PR   | Biome, svelte-check, public tree, `npm audit` of production dependencies, Vitest, build |
| `ci`     | `e2e`    | same, after `checks` passes | Playwright                                                                              |
| `uptime` | `check`  | every ten minutes           | The site answers `/health` and the home page; a failed run notifies the owner           |

## Release (maintainers)

1. Bump the version in `package.json` and move the `Unreleased` section of `CHANGELOG.md` to
   the new version.
2. Merge to main and then `git tag vX.Y.Z && git push origin vX.Y.Z`.

Never move or delete a published tag: a bad release is fixed with the next one.

## Security

Do not open a public issue for a vulnerability: see [SECURITY.md](SECURITY.md).
