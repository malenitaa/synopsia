import type { ErrorDeCodigo, LoQueLleva } from '#dominio/perfil-compartido.ts';

const COMO_CONSEGUIRLO =
  'Hay que armarlo de nuevo: pedile a la otra persona que lo genere otra vez desde afinidad y te lo mande entero.';

export function mensajeDeCodigo(error: ErrorDeCodigo): string {
  switch (error.tipo) {
    case 'codigo-ilegible':
      return `No pudimos leer ese código. Puede estar cortado o no ser un código de afinidad. ${COMO_CONSEGUIRLO}`;
    case 'version-desconocida':
      return `Ese código es de una versión de afinidad que no conocemos (la ${error.version}). Recargá la página y, si sigue igual, hay que armarlo de nuevo.`;
    case 'codigo-invalido':
      return `Ese código tiene datos que no esperábamos y no lo abrimos. ${COMO_CONSEGUIRLO}`;
  }
}

export function descripcionDeLoQueLleva(lleva: LoQueLleva): string {
  const watchlist = `tu watchlist (${lleva.enWatchlist} películas)`;
  if (lleva.vistas === 0) {
    return `Este código lleva ${watchlist}. No lleva tus puntajes ni lo que viste.`;
  }
  return `Este código lleva ${watchlist} y tus ${lleva.vistas} películas vistas, con ${lleva.conPuntaje} puntajes, tus likes y tus revistas. Quien lo reciba ve todos tus puntajes.`;
}
