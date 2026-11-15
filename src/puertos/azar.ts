/** Fuente de azar. Con semilla, la misma entrada da siempre el mismo resultado. */
export interface Azar {
  /** Un número en [0, 1). */
  siguiente(): number;
}
