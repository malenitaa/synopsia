# Contribuir a afinidad

Gracias por sumarte. Para algo más grande que un arreglo, abrí o tomá un issue primero así
acordamos el enfoque. Los issues con `ready` se pueden arrancar ya.

## Preparar el entorno

Necesitás Node 24 y npm 11.

```sh
git clone https://github.com/malenitaa/afinidad.git && cd afinidad
npm ci
npm test
```

Para ver la web:

```sh
npm run dev
```

Para los tests de punta a punta, una vez: `npx playwright install chromium`.

[AGENTS.md](AGENTS.md) tiene la estructura y las convenciones; los agentes que trabajan en el
repo también lo leen.

## Pull requests

- Un issue, un PR, menos de un día. El PR dice `Closes #N`.
- Rama por PR con prefijo del tipo: `feat/export-letterboxd`, `fix/escala-imdb`.
- `npm test` y `npm run lint` en verde.
- Título en commit convencional con alcance: `feat(modelo): …`, `fix(importacion): …`, `docs: …`.
  Es el mensaje del squash.
- Todo en castellano: código, comentarios, mensajes y docs.
- Lo visible para quien usa suma una línea en `CHANGELOG.md` bajo `Unreleased`.
- No subas la versión: eso lo hace la release.

## Qué va en este repo

Código, docs de uso y docs de contribución. Notas de diseño, investigación, planes, revisiones
y notas de agentes quedan afuera. El chequeo `arbol-publico` falla ante un archivo fuera de la
lista de `scripts/arbol-publico.sh`; un tipo de archivo nuevo se suma a la lista en el mismo
PR, con el motivo. Sin datos reales de personas, tampoco en fixtures.

## CI

Todo está en `.github/workflows/`. Las acciones están fijadas por commit y Dependabot las mueve.

| Workflow | Cuándo                | Qué chequea                                                                |
| -------- | --------------------- | -------------------------------------------------------------------------- |
| `ci`     | push a main y cada PR | Biome, svelte-check, árbol público, `npm audit`, Vitest, build, Playwright |

## Release (quien mantiene)

1. Subí la versión en `package.json` y pasá la sección `Unreleased` de `CHANGELOG.md` a la
   versión nueva.
2. Mergeá a main y después `git tag vX.Y.Z && git push origin vX.Y.Z`.

Nunca muevas ni borres un tag publicado: una release mala se arregla con la siguiente.

## Seguridad

No abras un issue público por una vulnerabilidad: ver [SECURITY.md](SECURITY.md).
