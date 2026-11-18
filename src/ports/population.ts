import type { PopulationFilm } from '#domain/population.ts';
import type { ProfilePriorSettings } from '#domain/profile-agreement.ts';
import type { TasteSettings } from '#domain/taste-profile.ts';

/** The reference population: what the model knows that does not come from the people compared. */
export interface Population {
  /** The share of the films two people both watched on which they agree, over all pairs. */
  readonly baseAgreement: number;
  /** The spread of a typical film. A film is more or less divisive compared with it. */
  readonly typicalSpread: number;
  /** How fast each kind of attribute is believed, and the noise. Null until they are fitted. */
  readonly taste: TasteSettings | null;
  /** Where the compatibility of a pair starts, from their two profiles. Null until fitted. */
  readonly compatibility: ProfilePriorSettings | null;
  /** The catalog ids of the films two profiles are compared on, most rated first. */
  readonly referenceFilms: readonly string[];
  /** The compatibility at each percentile of the reference pairs. Empty until it is built. */
  readonly pairs: readonly number[];
  /** A film by its catalog id. Null when the population has too few ratings of it. */
  film(id: string): PopulationFilm | null;
}
