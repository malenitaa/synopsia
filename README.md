# afinidad

**Herramientas de cine a partir de tu export de Letterboxd o IMDb: qué ver de tu watchlist,
qué tan compatible sos con otra persona y qué ver en grupo en la cartelera de Buenos Aires.**

> Estado: **esqueleto**. Todavía no compara nada: hay estructura, criterios y tests
> pendientes. El roadmap está en [Issues](https://github.com/malenitaa/afinidad/issues).
> Nombre provisorio.

## Qué va a hacer

Las herramientas que daba Toolboxd, que cierra el 20 de noviembre de 2026, más las propias.
Todo sale del export que cada persona trae: afinidad no lee tu cuenta de Letterboxd.

- **Tirar el dado:** una película al azar de tu watchlist.
- **Elegir en grupo:** cada persona arma su código de perfil y salen las películas que más
  gente del grupo tiene en la watchlist.
- **Comparar dos personas:** qué tan compatibles son, con un intervalo que se ensancha cuando
  hay pocos datos y leyendo cada puntaje en la escala de quien lo puso.
- **Mostrar lo que tienen en común:** directores, actores, décadas, países y compositores, de
  lo más raro a lo más común, la película que una vio y a la otra le va a encantar, y dónde
  chocan.
- **Recomendaciones, películas parecidas y un mapa** de diez mil películas con tu historial
  encima.
- **La cartelera de Buenos Aires:** de 3 a 6 personas, la película donde es más probable que
  nadie salga arrepentido.
- **Gente con tu gusto,** solo entre quienes eligieron aparecer.

Decide un modelo estadístico, no un LLM. Cómo se calcula y cómo se validó va a estar en
[docs/metodologia.md](docs/metodologia.md).

## Qué manda y a quién

- **Tu export:** se lee en tu navegador y no se sube.
- **El servidor de afinidad:** recibe títulos o ids para buscar metadata, nunca tus puntajes,
  y no los guarda.
- **El link para compartir:** lleva el resultado, no tu historial.
- **Tu código de perfil:** lleva lo que elijas, solo tu watchlist o tu historial con puntajes.
  No pasa por el servidor. Quien lo recibe ve lo que lleva.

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
