import type { PopulationFilm } from '#domain/population.ts';
import type { TasteSettings } from '#domain/taste-profile.ts';

/** The reference population: what the model knows that does not come from the people compared. */
export interface Population {
  /** The share of the films two people both watched on which they agree, over all pairs. */
  readonly baseAgreement: number;
  /** The spread of a typical film. A film is more or less divisive compared with it. */
  readonly typicalSpread: number;
  /** How fast each kind of attribute is believed, and the noise. Null until they are fitted. */
  readonly taste: TasteSettings | null;
  /** A film by its catalog id. Null when the population has too few ratings of it. */
  film(id: string): PopulationFilm | null;
}
