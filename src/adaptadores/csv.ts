// CSV como lo escriben Letterboxd e IMDb: comillas solo donde hace falta, "" para una comilla,
// fin de línea CRLF o LF, y a veces un BOM al principio.
export function parsearCsv(texto: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = '';
  let comillas = false;
  const t = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;

  const cerrarFila = () => {
    fila.push(campo);
    if (fila.length > 1 || fila[0] !== '') filas.push(fila);
    fila = [];
    campo = '';
  };

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ',') {
      fila.push(campo);
      campo = '';
    } else if (c === '\n') cerrarFila();
    else if (c === '\r') {
      if (t[i + 1] === '\n') i++;
      cerrarFila();
    } else campo += c;
  }
  if (campo !== '' || fila.length > 0) cerrarFila();
  return filas;
}

export type Tabla = { filas: Record<string, string>[] };

/** Arma filas por nombre de columna. Columnas extra se ignoran, así un cambio menor de formato no rompe. */
export function tablaConColumnas(
  texto: string,
  columnas: readonly string[],
): { ok: true; tabla: Tabla } | { ok: false; faltan: string[] } {
  const [encabezado = [], ...resto] = parsearCsv(texto);
  const faltan = columnas.filter((c) => !encabezado.includes(c));
  if (faltan.length > 0) return { ok: false, faltan };
  const filas = resto.map((f) =>
    Object.fromEntries(columnas.map((c) => [c, f[encabezado.indexOf(c)] ?? ''])),
  );
  return { ok: true, tabla: { filas } };
}
