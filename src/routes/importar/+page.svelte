<script lang="ts">
  // Página mínima para traer el export. El diseño llega con la dirección visual.
  import type { ErrorDeImportacion, Historial, Resultado } from '#dominio/historial.ts';
  import { mensajeDeImportacion } from '#interfaz/mensajes-importacion.ts';
  import { sesion } from '#interfaz/sesion.svelte.ts';
  import { importarCarpetaDeLetterboxd, importarZipDeLetterboxd } from '../../composicion.ts';

  let resultado = $state<Resultado<Historial, ErrorDeImportacion> | null>(null);

  $effect(() => {
    if (resultado?.ok) sesion.historial = resultado.valor;
  });

  async function desdeZip(e: Event) {
    const archivo = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!archivo) return;
    resultado = importarZipDeLetterboxd(new Uint8Array(await archivo.arrayBuffer()));
  }

  // Safari en Mac descomprime el zip solo: también se acepta la carpeta.
  async function desdeCarpeta(e: Event) {
    const lista = (e.currentTarget as HTMLInputElement).files;
    if (!lista) return;
    const archivos = new Map<string, Uint8Array>();
    for (const f of lista) {
      archivos.set(f.webkitRelativePath || f.name, new Uint8Array(await f.arrayBuffer()));
    }
    resultado = importarCarpetaDeLetterboxd(archivos);
  }
</script>

<svelte:head>
  <title>Traé tu export · afinidad</title>
</svelte:head>

<h1>Traé tu export de Letterboxd</h1>
<p>Se lee en tu teléfono o tu compu. No se sube a ningún lado.</p>

<label>
  El zip que bajaste
  <input type="file" accept=".zip,application/zip" onchange={desdeZip} />
</label>

<label>
  O la carpeta, si tu navegador lo descomprimió
  <input type="file" webkitdirectory multiple onchange={desdeCarpeta} />
</label>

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
  <a href="/dado">Tirar el dado sobre mi watchlist</a>
{:else if resultado}
  <p role="alert">{mensajeDeImportacion(resultado.error)}</p>
{/if}
