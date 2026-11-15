<script lang="ts">
  // Página mínima del dado. El diseño llega con la dirección visual.
  import type { ErrorDelDado } from '#dominio/dado.ts';
  import type { Pelicula, Resultado } from '#dominio/historial.ts';
  import { mensajeDelDado } from '#interfaz/mensajes-dado.ts';
  import { sesion } from '#interfaz/sesion.svelte.ts';
  import { tirarElDado } from '../../composicion.ts';

  let tirada = $state<Resultado<Pelicula, ErrorDelDado> | null>(null);

  function tirar() {
    if (sesion.historial) tirada = tirarElDado(sesion.historial.watchlist);
  }
</script>

<svelte:head>
  <title>Tirá el dado · afinidad</title>
</svelte:head>

<h1>Tirá el dado</h1>

{#if !sesion.historial}
  <p>Para elegir de tu watchlist, primero traé tu export de Letterboxd.</p>
  <a href="/importar">Traer mi export</a>
{:else if sesion.historial.watchlist.length === 0}
  <p role="alert">{mensajeDelDado({ tipo: 'watchlist-vacia' })}</p>
{:else}
  <p>Una película al azar entre las {sesion.historial.watchlist.length} de tu watchlist.</p>
  <button type="button" onclick={tirar}>{tirada ? 'Tirar de nuevo' : 'Tirar el dado'}</button>
  {#if tirada?.ok}
    <p data-testid="pelicula">
      {tirada.valor.titulo}{tirada.valor.anio === null ? '' : ` (${tirada.valor.anio})`}
    </p>
  {:else if tirada}
    <p role="alert">{mensajeDelDado(tirada.error)}</p>
  {/if}
{/if}
