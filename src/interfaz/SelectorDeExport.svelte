<script lang="ts">
  // Los dos caminos para traer un export: el zip, o la carpeta que deja Safari al descomprimirlo.
  import type { ErrorDeImportacion, Historial, Resultado } from '#dominio/historial.ts';
  import { importarCarpetaDeLetterboxd, importarZipDeLetterboxd } from '../composicion.ts';

  let { alLeer }: { alLeer: (resultado: Resultado<Historial, ErrorDeImportacion>) => void } =
    $props();

  async function desdeZip(e: Event) {
    const archivo = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!archivo) return;
    alLeer(importarZipDeLetterboxd(new Uint8Array(await archivo.arrayBuffer())));
  }

  async function desdeCarpeta(e: Event) {
    const lista = (e.currentTarget as HTMLInputElement).files;
    if (!lista) return;
    const archivos = new Map<string, Uint8Array>();
    for (const f of lista) {
      archivos.set(f.webkitRelativePath || f.name, new Uint8Array(await f.arrayBuffer()));
    }
    alLeer(importarCarpetaDeLetterboxd(archivos));
  }
</script>

<label>
  El zip que bajaste
  <input type="file" accept=".zip,application/zip" onchange={desdeZip} />
</label>

<label>
  O la carpeta, si tu navegador lo descomprimió
  <input type="file" webkitdirectory multiple onchange={desdeCarpeta} />
</label>
