# ADR-0005 · Qué va en el repo y en qué idioma

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

El repo arranca privado y se publica más adelante. Lo que se versiona hoy queda en el
historial cuando se abra, así que el orden se decide ahora y no al publicar.

## Decisión

**El árbol versionado tiene solo código, docs de uso y docs de contribución. Todo lo interno
(spec, handoff, planes, notas de sesiones) vive en `docs/interno/`, que git ignora. Todo va en
castellano rioplatense: código, comentarios, commits y docs.**

- Raíz: `README.md`, `LICENSE`, `CONTRIBUTING.md`, `SECURITY.md`, `CHANGELOG.md`,
  `AGENTS.md` y `CLAUDE.md` (una línea, `@AGENTS.md`).
- `docs/`: docs para quien usa o contribuye (`metodologia.md`, `adr/`).
- `scripts/arbol-publico.sh` corre en la CI y falla ante un archivo versionado fuera de la
  lista permitida. Sumar un tipo de archivo es a propósito, en el mismo PR.
- Ningún archivo versionado lleva nombre real, email o dato de una persona. Los commits se
  firman con el usuario de GitHub y su email `noreply`. Sin líneas de coautoría.
- Los criterios de aceptación viven en la spec interna y, para el equipo, en los issues: cada
  issue `resultado` lleva su criterio completo.

## Alternativas consideradas

| Alternativa                                     | Por qué no                                                     |
| ----------------------------------------------- | -------------------------------------------------------------- |
| `SPEC.md` y `HANDOFF.md` versionados en la raíz | Quedan en el historial público al abrir el repo                |
| Inglés en el código                             | El producto, la gente que lo usa y el equipo hablan castellano |

## Consecuencias

- `docs/interno/` no tiene backup en git. Si el equipo necesita compartirlo, se vuelve un
  repo privado aparte clonado en esa carpeta.
- Identificadores en castellano sin tildes ni eñes en el código (`senial`, `anio`); en los
  textos de la interfaz, con todas las letras.

## Cómo se verifica

`bash scripts/arbol-publico.sh` sale con 0. `git check-ignore docs/interno/SPEC.md` lo
muestra como ignorado.
