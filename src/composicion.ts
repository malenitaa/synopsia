// Único lugar donde se enchufan los adaptadores a los casos de uso del dominio.
// Las páginas y los endpoints de src/routes/ piden lo que necesitan acá.
import {
  type ArchivosDeExport,
  archivosDesdeZip,
  leerExportLetterboxd,
} from '#adaptadores/letterboxd-export/leer-export.ts';
import type { ErrorDeImportacion, Historial, Resultado } from '#dominio/historial.ts';

type Importacion = Resultado<Historial, ErrorDeImportacion>;

export function importarZipDeLetterboxd(zip: Uint8Array): Importacion {
  const archivos = archivosDesdeZip(zip);
  return archivos.ok ? leerExportLetterboxd(archivos.valor) : archivos;
}

export function importarCarpetaDeLetterboxd(archivos: ArchivosDeExport): Importacion {
  return leerExportLetterboxd(archivos);
}
