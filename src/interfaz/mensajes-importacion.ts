import type { ErrorDeImportacion } from '#dominio/historial.ts';

const COMO_EXPORTAR =
  'Exportalo desde letterboxd.com: en Settings, la pestaña Data, botón Export your data. Subí el zip que baja, o la carpeta si tu navegador lo descomprimió.';

export function mensajeDeImportacion(error: ErrorDeImportacion): string {
  switch (error.tipo) {
    case 'zip-ilegible':
      return `No pudimos abrir el zip. Puede estar incompleto o no ser un zip. ${COMO_EXPORTAR}`;
    case 'no-es-un-export':
      return `No encontramos watched.csv, así que no parece un export de Letterboxd. ${COMO_EXPORTAR}`;
    case 'faltan-columnas':
      return `En ${error.archivo} faltan las columnas ${error.faltan.join(', ')}. Puede que Letterboxd haya cambiado el formato o que el archivo esté editado. ${COMO_EXPORTAR}`;
    case 'valor-invalido':
      return `En ${error.archivo}, fila ${error.fila}, la columna ${error.columna} tiene un valor que no esperábamos. ${COMO_EXPORTAR}`;
  }
}
