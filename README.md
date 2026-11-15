# afinidad

**Compará tu gusto de cine con el de otra persona a partir de Letterboxd o IMDb, y elijan qué
ver juntas en la cartelera de Buenos Aires.**

> Estado: **esqueleto**. Todavía no compara nada: hay estructura, criterios y tests
> pendientes. El roadmap está en [Issues](https://github.com/malenitaa/afinidad/issues).
> Nombre provisorio.

## Qué va a hacer

- **Comparar dos personas:** soltás tu export de Letterboxd o IMDb y el de otra persona, y ves
  qué tan compatibles son, con un intervalo que se ensancha cuando hay pocos datos.
- **Mostrar lo que tienen en común:** directores, actores, décadas, países y compositores, de
  lo más raro a lo más común, la película que una vio y a la otra le va a encantar, y dónde
  chocan.
- **Elegir en grupo:** de 3 a 6 personas, la película de la cartelera donde es más probable
  que nadie salga arrepentido.

Decide un modelo estadístico, no un LLM. Cómo se calcula y cómo se validó va a estar en
[docs/metodologia.md](docs/metodologia.md).

## Qué manda y a quién

- **Tu export:** se lee en tu navegador y no se sube.
- **El servidor de afinidad:** recibe títulos o ids para buscar metadata, nunca tus puntajes,
  y no los guarda.
- **El link para compartir:** lleva el resultado, no tu historial.

## Correr y probar

Necesitás Node 24.

```bash
npm ci
npm test            # unitarios e integración (hoy, todo pendiente)
npm run lint        # Biome, svelte-check y chequeo del árbol público
npm run test:e2e    # Playwright (hace falta npx playwright install chromium)
npm run dev         # http://localhost:5173
```

## Roadmap, contribuir, seguridad

- **Roadmap:** [Issues](https://github.com/malenitaa/afinidad/issues).
- **Contribuir:** [CONTRIBUTING.md](CONTRIBUTING.md).
- **Seguridad:** [SECURITY.md](SECURITY.md), para reportar en privado.
- **Cambios:** [CHANGELOG.md](CHANGELOG.md).

## Licencia

[MIT](LICENSE). Cubre el código. Los datos de TMDB, MovieLens y la cartelera son de sus
dueños y no están en este repo.
