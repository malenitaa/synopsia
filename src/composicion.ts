// Único lugar donde se enchufan los adaptadores a los casos de uso del dominio.
// Las páginas y los endpoints de src/routes/ piden lo que necesitan acá.
import { azarConSemilla, semillaDelSistema } from '#adaptadores/azar/azar-con-semilla.ts';
import { abrirCodigo, armarCodigo } from '#adaptadores/codigo-de-perfil/codigo-de-perfil.ts';
import {
  type ArchivosDeExport,
  archivosDesdeZip,
  leerExportLetterboxd,
} from '#adaptadores/letterboxd-export/leer-export.ts';
import {
  contar,
  dondeChocan,
  enQueCoinciden,
  favoritasQueLaOtraNoVio,
} from '#dominio/comparacion.ts';
import { type ErrorDelDado, tirarDado } from '#dominio/dado.ts';
import type { ErrorDeImportacion, Historial, Pelicula, Resultado } from '#dominio/historial.ts';
import type { ErrorDeCodigo, NivelDeCodigo, PerfilCompartido } from '#dominio/perfil-compartido.ts';
import type { Azar } from '#puertos/azar.ts';

type Importacion = Resultado<Historial, ErrorDeImportacion>;

export function importarZipDeLetterboxd(zip: Uint8Array): Importacion {
  const archivos = archivosDesdeZip(zip);
  return archivos.ok ? leerExportLetterboxd(archivos.valor) : archivos;
}

export function importarCarpetaDeLetterboxd(archivos: ArchivosDeExport): Importacion {
  return leerExportLetterboxd(archivos);
}

let azar: Azar | undefined;

export function tirarElDado(watchlist: readonly Pelicula[]): Resultado<Pelicula, ErrorDelDado> {
  azar ??= azarConSemilla(semillaDelSistema());
  return tirarDado(watchlist, azar);
}

const CUANTAS_POR_LISTA = 10;

export function compararHistoriales(a: Historial, b: Historial) {
  return {
    conteos: contar(a, b),
    coinciden: enQueCoinciden(a, b, CUANTAS_POR_LISTA),
    chocan: dondeChocan(a, b, CUANTAS_POR_LISTA),
    favoritasDeA: favoritasQueLaOtraNoVio(a, b, CUANTAS_POR_LISTA),
    favoritasDeB: favoritasQueLaOtraNoVio(b, a, CUANTAS_POR_LISTA),
  };
}

export function armarCodigoDePerfil(historial: Historial, nivel: NivelDeCodigo): string {
  return armarCodigo(historial, nivel);
}

export function abrirCodigoDePerfil(texto: string): Resultado<PerfilCompartido, ErrorDeCodigo> {
  return abrirCodigo(texto);
}
