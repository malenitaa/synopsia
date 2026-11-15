import type { ErrorDelDado } from '#dominio/dado.ts';

export function mensajeDelDado(error: ErrorDelDado): string {
  switch (error.tipo) {
    case 'watchlist-vacia':
      return 'Tu watchlist está vacía. Sumá películas a tu watchlist en Letterboxd, bajá el export de nuevo y volvé a traerlo.';
  }
}
