// Único lugar donde se enchufan los adaptadores a los casos de uso del dominio.
// Las páginas y los endpoints de src/routes/ piden lo que necesitan acá.
import { azarConSemilla, semillaDelSistema } from '#adaptadores/azar/azar-con-semilla.ts';
import {
  type ArchivosDeExport,
  archivosDesdeZip,
  leerExportLetterboxd,
} from '#adaptadores/letterboxd-export/leer-export.ts';
import { type ErrorDelDado, tirarDado } from '#dominio/dado.ts';
import type { ErrorDeImportacion, Historial, Pelicula, Resultado } from '#dominio/historial.ts';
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
