# ADR-0002 · Arquitectura hexagonal

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

afinidad lee de cinco fuentes externas (export de Letterboxd, export de IMDb, perfil público
de Letterboxd, TMDB, cartelera) y de una población de referencia armada offline. Va a vivir
meses y el código lo escribe un agente. La lógica que importa, el modelo, se tiene que probar
sin red.

## Decisión

**Dominio, puertos y adaptadores, con las dependencias apuntando hacia adentro.**

```
src/
  dominio/       tipos (Pelicula, Senial, Perfil, Compatibilidad) y casos de uso; sin red ni frameworks
  puertos/       interfaces que pide el dominio: historial, catálogo, población, cartelera, azar
  adaptadores/   letterboxd-export, imdb-export, letterboxd-publico, tmdb, poblacion, cartelera, errores
  interfaz/      componentes Svelte
  routes/        páginas y endpoints de SvelteKit; solo llaman a la composición
  composicion.ts el único lugar que enchufa adaptadores a casos de uso
test/            espejo de src/, con fakes en test/fakes/
e2e/             flujos de Playwright
```

- Un puerto por necesidad del dominio, no por sistema externo: `Catalogo` resuelve una
  película a su metadata, venga de TMDB o de otra fuente.
- `src/dominio/` solo importa de `src/dominio/` y de `src/puertos/`, y los puertos solo del
  dominio. Un test lo exige.

## Alternativas consideradas

| Alternativa                      | Por qué no                                                                                              |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Carpetas por concepto, sin capas | Con cinco fuentes externas, el agente termina llamando a TMDB desde el modelo y los tests necesitan red |
| Un servicio por fuente           | Seis servicios para un equipo chico                                 |

## Consecuencias

- Cambiar TMDB por otra fuente de metadata es escribir un adaptador nuevo.
- Hay más archivos que en un proyecto plano; cada uno chico.

## Cómo se verifica

`test/arquitectura/dominio-aislado.test.ts` falla si un archivo de `src/dominio/` o de
`src/puertos/` importa algo de afuera o usa `fetch`.
