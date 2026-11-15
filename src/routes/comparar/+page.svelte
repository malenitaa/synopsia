<script lang="ts">
  // Página mínima de la comparación sin modelo. El diseño llega con la dirección visual.
  import type { ErrorDeImportacion, Historial, Pelicula, Resultado } from '#dominio/historial.ts';
  import { mensajeDeImportacion } from '#interfaz/mensajes-importacion.ts';
  import SelectorDeExport from '#interfaz/SelectorDeExport.svelte';
  import { sesion } from '#interfaz/sesion.svelte.ts';
  import { compararHistoriales } from '../../composicion.ts';

  let otra = $state<Historial | null>(null);
  let error = $state<ErrorDeImportacion | null>(null);

  const comparacion = $derived(
    sesion.historial && otra ? compararHistoriales(sesion.historial, otra) : null,
  );

  function alLeerElMio(r: Resultado<Historial, ErrorDeImportacion>) {
    error = r.ok ? null : r.error;
    if (r.ok) sesion.historial = r.valor;
  }

  function alLeerElOtro(r: Resultado<Historial, ErrorDeImportacion>) {
    error = r.ok ? null : r.error;
    if (r.ok) otra = r.valor;
  }

  const nombre = (p: Pelicula) => (p.anio === null ? p.titulo : `${p.titulo} (${p.anio})`);
</script>

<svelte:head>
  <title>Comparar · afinidad</title>
</svelte:head>

<h1>Comparar con otra persona</h1>
<p>Hacen falta los dos exports. Se leen acá y no se suben a ningún lado.</p>

<section>
  <h2>Vos</h2>
  {#if sesion.historial}
    <p data-testid="mio-listo">Tu export ya está: {sesion.historial.vistas.length} vistas.</p>
  {:else}
    <SelectorDeExport alLeer={alLeerElMio} />
  {/if}
</section>

<section>
  <h2>La otra persona</h2>
  {#if otra}
    <p data-testid="otro-listo">Su export ya está: {otra.vistas.length} vistas.</p>
  {:else}
    <SelectorDeExport alLeer={alLeerElOtro} />
  {/if}
</section>

{#if error}
  <p role="alert">{mensajeDeImportacion(error)}</p>
{/if}

{#if comparacion}
  {@const c = comparacion.conteos}
  <section data-testid="conteos">
    <h2>Qué vieron</h2>
    <dl>
      <dt>Solo vos</dt>
      <dd>{c.soloA}</dd>
      <dt>Las dos</dt>
      <dd>{c.lasDos}</dd>
      <dt>Solo la otra persona</dt>
      <dd>{c.soloB}</dd>
    </dl>

    <h2>De las {c.puntuadasPorLasDos} que puntuaron las dos</h2>
    <dl>
      <dt>Puntuaste más alto vos</dt>
      <dd>{c.aMasAlto}</dd>
      <dt>Le pusieron lo mismo</dt>
      <dd>{c.iguales}</dd>
      <dt>Puntuó más alto la otra persona</dt>
      <dd>{c.bMasAlto}</dd>
    </dl>
    <p>
      Esto cuenta las estrellas tal como las pusieron. Si una de las dos puntúa siempre más
      alto, es su forma de usar las estrellas, no que les gusten cosas distintas. Las listas de
      abajo leen cada puntaje contra la media de quien lo puso.
    </p>
  </section>

  <section data-testid="coinciden">
    <h2>En qué coinciden</h2>
    {#if comparacion.coinciden.length === 0}
      <p>Todavía no hay películas que las dos hayan puntuado por encima de su media.</p>
    {:else}
      <table>
        <thead>
          <tr><th>Película</th><th>Vos</th><th>La otra persona</th></tr>
        </thead>
        <tbody>
          {#each comparacion.coinciden as p (nombre(p.pelicula))}
            <tr><td>{nombre(p.pelicula)}</td><td>{p.a}</td><td>{p.b}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  <section data-testid="chocan">
    <h2>Dónde chocan</h2>
    {#if comparacion.chocan.length === 0}
      <p>No hay choques: ninguna le gustó a una y le disgustó a la otra.</p>
    {:else}
      <table>
        <thead>
          <tr><th>Película</th><th>Vos</th><th>La otra persona</th></tr>
        </thead>
        <tbody>
          {#each comparacion.chocan as p (nombre(p.pelicula))}
            <tr><td>{nombre(p.pelicula)}</td><td>{p.a}</td><td>{p.b}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </section>

  <section data-testid="favoritas-mias">
    <h2>Tus favoritas que la otra persona no vio</h2>
    <ol>
      {#each comparacion.favoritasDeA as v (nombre(v))}
        <li>{nombre(v)}</li>
      {:else}
        <li>Ninguna: vio todas tus favoritas.</li>
      {/each}
    </ol>
  </section>

  <section data-testid="favoritas-suyas">
    <h2>Sus favoritas que vos no viste</h2>
    <ol>
      {#each comparacion.favoritasDeB as v (nombre(v))}
        <li>{nombre(v)}</li>
      {:else}
        <li>Ninguna: viste todas sus favoritas.</li>
      {/each}
    </ol>
  </section>
{/if}
