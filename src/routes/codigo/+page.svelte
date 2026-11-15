<script lang="ts">
  // Página mínima para armar el código de perfil. El diseño llega con la dirección visual.
  import { type NivelDeCodigo, queLleva } from '#dominio/perfil-compartido.ts';
  import { descripcionDeLoQueLleva } from '#interfaz/mensajes-codigo.ts';
  import { sesion } from '#interfaz/sesion.svelte.ts';
  import { armarCodigoDePerfil } from '../../composicion.ts';

  // Arranca en lo mínimo: compartir puntajes es una decisión, no el valor por defecto.
  let nivel = $state<NivelDeCodigo>('watchlist');
  let copiado = $state(false);

  const codigo = $derived(sesion.historial ? armarCodigoDePerfil(sesion.historial, nivel) : '');
  const lleva = $derived(sesion.historial ? queLleva(sesion.historial, nivel) : null);

  async function copiar() {
    await navigator.clipboard.writeText(codigo);
    copiado = true;
  }

  $effect(() => {
    // Si cambia el código, lo copiado antes ya no es lo que se ve.
    codigo;
    copiado = false;
  });
</script>

<svelte:head>
  <title>Tu código de perfil · afinidad</title>
</svelte:head>

<h1>Tu código de perfil</h1>

{#if !sesion.historial || !lleva}
  <p>Para armar tu código, primero traé tu export de Letterboxd.</p>
  <a href="/importar">Traer mi export</a>
{:else}
  <p>
    Es un texto que le pasás a quien quieras. Se arma acá y no pasa por nuestro servidor: lo ve
    solo quien lo reciba.
  </p>

  <fieldset>
    <legend>Qué querés compartir</legend>
    <label>
      <input type="radio" bind:group={nivel} value="watchlist" />
      Solo mi watchlist, para elegir qué ver en grupo
    </label>
    <label>
      <input type="radio" bind:group={nivel} value="historial" />
      Mi historial con puntajes, para que comparen su gusto con el mío
    </label>
  </fieldset>

  <p data-testid="que-lleva">{descripcionDeLoQueLleva(lleva)}</p>

  <button type="button" onclick={copiar}>{copiado ? 'Copiado' : 'Copiar el código'}</button>
  <a download="mi-codigo-afinidad.txt" href={`data:text/plain;charset=utf-8,${codigo}`}>
    Bajarlo como archivo
  </a>
  <p>
    Si es largo y tu app de mensajes lo corta, mandá el archivo.
  </p>

  <label>
    Tu código
    <textarea data-testid="codigo" readonly rows="4" value={codigo}></textarea>
  </label>
{/if}
