# ADR-0004 · Licencia MIT

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

afinidad va a ser público. Es un servicio web: nadie lo instala, se usa desde el sitio. Lo que
lo hace valioso es el producto andando y la población de referencia, no que el código quede
cerrado.

## Decisión

**MIT, con copyright a nombre de `malenitaa`, el usuario de GitHub de la autora.**

- Ningún dato personal de quien lo escribe en el `LICENSE`, el `package.json` ni las docs.
- La licencia cubre el código. Los datos de TMDB, MovieLens y la cartelera siguen siendo de
  sus dueños y no se versionan en el repo; el README lo dice.

## Alternativas consideradas

| Alternativa  | Por qué no                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AGPL-3.0     | Obliga a publicar el código de un clon servido por red. Tiene sentido si el miedo es un clon cerrado; hoy no lo es, y espanta a quien quiere reusar el modelo |
| Apache-2.0   | Su ventaja, el permiso de patentes y el aviso de cambios, pesa poco en una web chica                                                                          |
| Sin licencia | Nadie podría reusar ni el parser de exports, que es útil para otros proyectos                                                                                 |

## Consecuencias

- Cualquiera puede copiarlo, incluso cerrado. Si eso deja de estar bien, el cambio a AGPL es
  fácil mientras haya un solo autor: después pide el acuerdo de todos (`git shortlog -sne`).

## Cómo se verifica

`gh api repos/{owner}/{repo}/license --jq .license.spdx_id` devuelve `MIT` y
`package.json` dice `"license": "MIT"`.
