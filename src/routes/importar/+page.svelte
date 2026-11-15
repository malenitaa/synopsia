<script lang="ts">
  // Página mínima para traer el export. El diseño llega con la dirección visual.
  import type { ErrorDeImportacion, Historial, Resultado } from '#dominio/historial.ts';
  import { mensajeDeImportacion } from '#interfaz/mensajes-importacion.ts';
  import SelectorDeExport from '#interfaz/SelectorDeExport.svelte';
  import { sesion } from '#interfaz/sesion.svelte.ts';

  let resultado = $state<Resultado<Historial, ErrorDeImportacion> | null>(null);

  function alLeer(r: Resultado<Historial, ErrorDeImportacion>) {
    resultado = r;
    if (r.ok) sesion.historial = r.valor;
  }
</script>

<svelte:head>
  <title>Traé tu export · afinidad</title>
</svelte:head>

<h1>Traé tu export de Letterboxd</h1>
<p>Se lee en tu teléfono o tu compu. No se sube a ningún lado.</p>

<SelectorDeExport {alLeer} />

{#if resultado?.ok}
  {@const h = resultado.valor}
  <dl data-testid="resumen">
    <dt>Vistas</dt>
    <dd>{h.vistas.length}</dd>
    <dt>Con puntaje</dt>
    <dd>{h.vistas.filter((v) => v.puntaje !== null).length}</dd>
    <dt>Con like</dt>
    <dd>{h.vistas.filter((v) => v.like).length}</dd>
    <dt>Revistas</dt>
    <dd>{h.vistas.reduce((total, v) => total + v.revistas, 0)}</dd>
    <dt>En la watchlist</dt>
    <dd>{h.watchlist.length}</dd>
  </dl>
  <nav>
    <a href="/dado">Tirar el dado sobre mi watchlist</a>
    <a href="/comparar">Comparar con otra persona</a>
    <a href="/codigo">Armar mi código de perfil</a>
  </nav>
{:else if resultado}
  <p role="alert">{mensajeDeImportacion(resultado.error)}</p>
{/if}
