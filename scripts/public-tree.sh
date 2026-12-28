#!/usr/bin/env bash
# Only what someone who uses or contributes needs is tracked. A new kind of file is added here, with a reason, in the same PR.
set -euo pipefail
ALLOWED=(
  README.md LICENSE CONTRIBUTING.md SECURITY.md CHANGELOG.md AGENTS.md CLAUDE.md
  .gitignore .gitattributes .npmrc .nvmrc .env.example
  package.json package-lock.json biome.json tsconfig.json vite.config.ts playwright.config.ts
  Dockerfile .dockerignore
  # The headers of the files Vercel serves by itself, which never go through our server.
  vercel.json
  '.github/*' 'scripts/*.sh' 'scripts/*.ts'
  'src/*' 'static/*' 'test/*' 'e2e/*'
  'docs/*.md' 'docs/adr/*.md'
  # The film catalog the app ships with: built from Wikidata, which is CC0.
  catalog/films.json.gz
  # The names of people, genres and countries shown next to a film: also from Wikidata.
  catalog/labels.json.gz
  # The TMDB id of the people named in the app, to show their photo: also from Wikidata.
  catalog/people.json.gz
  # The Spanish titles of the catalog's films, for the showtimes job: also from Wikidata.
  catalog/spanish-titles.json.gz
  # Aggregates of MovieLens 32M the app ships with, under the MovieLens license conditions and
  # not under MIT: the notice in the folder says so. The dataset itself never goes in.
  movielens/NOTICE.md movielens/reference.json.gz movielens/similar.json.gz
  # How many people rated three or more films of each director and cast member above their
  # mean: also an aggregate of MovieLens 32M, under the same conditions.
  movielens/rarity.json.gz
)
failed=0
while IFS= read -r f; do
  ok=0
  # shellcheck disable=SC2053 # $p is a pattern on purpose
  for p in "${ALLOWED[@]}"; do [[ $f == $p ]] && { ok=1; break; }; done
  [[ $ok == 1 ]] || { echo "not allowed in the repo: $f"; failed=1; }
done < <(git ls-files --cached --others --exclude-standard)
exit "$failed"
