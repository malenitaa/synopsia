# ADR-0001 · TypeScript para la web y el modelo

**Fecha:** 15/11/2026 · **Estado:** aceptado · **Autora:** malenitaa

## Contexto

afinidad es una web mobile first. El cálculo de compatibilidad corre en el navegador, para que
el historial de cada persona no salga de su teléfono, y unas pocas funciones sin estado corren
en el servidor (TMDB, perfil público de Letterboxd). El modelo se valida offline contra
MovieLens.

El riesgo de usar dos lenguajes es validar un modelo y publicar otro: si la validación
reimplementa el modelo en Python, lo que se mide no es lo que corre en producción.

## Decisión

**El dominio, el modelo y la web van en TypeScript. La validación corre el mismo código
TypeScript sobre MovieLens y escribe los resultados en archivos; Python solo los lee para
graficar y armar el informe de `docs/metodologia.md`.**

- TypeScript estricto (`strict: true`), Node 24 LTS.
- El ajuste de hiperparámetros con MovieLens (priors de la población) puede hacerse en
  TypeScript o en Python, pero el resultado es un archivo de datos versionado que el dominio
  lee. El dominio nunca depende de Python.

## Alternativas consideradas

| Alternativa                                                   | Por qué no                                                                                                                                |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Modelo en Python en un servidor                               | Manda el historial al servidor, contra la privacidad de las etapas 1 y 2, y empaquetar Python en un VPS cuesta más que un contenedor Node |
| Modelo en Python para validar y en TypeScript para producción | Dos implementaciones que se separan con el tiempo; la validación deja de valer                                                            |
| Rust compilado a WASM                                         | Más rápido de lo que hace falta; suma una cadena de build y un segundo lenguaje sin necesidad medida                                      |
| Go para el servidor                                           | El front igual es TypeScript; dos lenguajes para unas pocas funciones sin estado                                                          |

## Consecuencias

- Sin PyMC ni Stan en producción: el modelo tiene que ser conjugado o aproximado (por ejemplo,
  normal jerárquico con priors empíricos y Monte Carlo para el intervalo). Lo define un spike.
- El Monte Carlo usa un generador aleatorio con semilla detrás de un puerto, para que los
  tests den siempre lo mismo.
- Python entra recién con el issue de validación, con `uv` y `ruff`.

## Cómo se verifica

`grep -rn "python\|pyodide" src/` da vacío. El script de validación importa de `src/dominio/`.
