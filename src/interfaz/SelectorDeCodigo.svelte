<script lang="ts">
  // Recibe el código de perfil de otra persona: pegado o como archivo.
  import type { Resultado } from '#dominio/historial.ts';
  import type { ErrorDeCodigo, PerfilCompartido } from '#dominio/perfil-compartido.ts';
  import { abrirCodigoDePerfil } from '../composicion.ts';

  let { alAbrir }: { alAbrir: (resultado: Resultado<PerfilCompartido, ErrorDeCodigo>) => void } =
    $props();

  let pegado = $state('');

  async function desdeArchivo(e: Event) {
    const archivo = (e.currentTarget as HTMLInputElement).files?.[0];
    if (archivo) alAbrir(abrirCodigoDePerfil(await archivo.text()));
  }
</script>

<label>
  Pegá el código que te mandó
  <textarea bind:value={pegado} rows="3" autocomplete="off" spellcheck="false"></textarea>
</label>
<button type="button" disabled={pegado.trim() === ''} onclick={() => alAbrir(abrirCodigoDePerfil(pegado))}>
  Abrir el código
</button>

<label>
  O el archivo que te mandó
  <input type="file" accept=".txt,text/plain" onchange={desdeArchivo} />
</label>
