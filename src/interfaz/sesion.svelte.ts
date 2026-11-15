import type { Historial } from '#dominio/historial.ts';

// El historial vive solo en la memoria de la pestaña: al recargar se pierde, a propósito.
// Solo se escribe desde el navegador; el servidor nunca lo toca.
export const sesion = $state<{ historial: Historial | null }>({ historial: null });
