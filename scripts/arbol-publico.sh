#!/usr/bin/env bash
# Solo se versiona lo que necesita quien usa o contribuye. Un tipo de archivo nuevo se suma acá, con motivo, en el mismo PR.
set -euo pipefail
PERMITIDO=(
  README.md LICENSE CONTRIBUTING.md SECURITY.md CHANGELOG.md AGENTS.md CLAUDE.md
  .gitignore .gitattributes .npmrc .nvmrc .env.example
  package.json package-lock.json biome.json tsconfig.json vite.config.ts playwright.config.ts
  Dockerfile compose.yml .dockerignore
  '.github/*' 'scripts/*.sh'
  'src/*' 'static/*' 'test/*' 'e2e/*'
  'docs/*.md' 'docs/adr/*.md'
)
falla=0
while IFS= read -r f; do
  ok=0
  # shellcheck disable=SC2053 # $p es un patrón a propósito
  for p in "${PERMITIDO[@]}"; do [[ $f == $p ]] && { ok=1; break; }; done
  [[ $ok == 1 ]] || { echo "no permitido en el repo: $f"; falla=1; }
done < <(git ls-files --cached --others --exclude-standard)
exit "$falla"
