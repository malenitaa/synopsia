import type { Result } from '#domain/history.ts';
import type { Billboard, ShowtimesError } from '#domain/showtimes.ts';

/** Where the showtimes of Buenos Aires cinemas come from. */
export interface Showtimes {
  /** The films on this week, with their screenings. */
  read(): Promise<Result<Billboard, ShowtimesError>>;
}
