// Where each cinema the sources list is, written by hand: no source says which zone of Greater
// Buenos Aires a cinema is in. A cinema missing here is placed in Buenos Aires, the only city the
// sources cover, with no zone, so it shows only when the whole city is picked; one is added here
// when its address is known.
import type { Place, Zone } from '#domain/showtimes.ts';

const BUENOS_AIRES = 'Buenos Aires';

const ZONE_OF: Record<string, Zone> = {
  // Atlas
  'Atlas Alcorta': 'city',
  'Atlas Caballito': 'city',
  'Atlas Flores': 'city',
  'Atlas Liniers': 'city',
  'Atlas Patio Bullrich': 'city',
  'Atlas Nordelta': 'north',
  'Atlas Catán': 'west',
  // Cinemark Hoyts, as our own file names them
  'Cinemark Hoyts Abasto': 'city',
  'Cinemark Hoyts Caballito': 'city',
  'Cinemark Hoyts DOT': 'city',
  'Cinemark Hoyts Palermo': 'city',
  'Cinemark Hoyts Parque Brown': 'city',
  'Cinemark Hoyts Puerto Madero': 'city',
  'Cinemark Hoyts Malvinas Argentinas': 'north',
  'Cinemark Hoyts Soleil': 'north',
  'Cinemark Hoyts Tortugas': 'north',
  'Cinemark Hoyts Unicenter': 'north',
  'Cinemark Hoyts Moreno': 'west',
  'Cinemark Hoyts Moron': 'west',
  'Cinemark Hoyts San Justo': 'west',
  'Cinemark Hoyts Alto Avellaneda': 'south',
  'Cinemark Hoyts Quilmes': 'south',
  'Cinemark Hoyts Temperley': 'south',
  // The names Sitedigo uses
  'Hoyts Abasto': 'city',
  'Hoyts Dot': 'city',
  'Cinemark Caballito': 'city',
  'Cinemark Palermo': 'city',
  'Cinemark Puerto Madero': 'city',
  'Multiplex Belgrano': 'city',
  'Multiplex Lavalle': 'city',
  'Multiplex Pilar': 'north',
  'Multiplex Canning': 'south',
  'Cinépolis Recoleta': 'city',
  'Cinépolis Houssay': 'city',
  'Showcase Belgrano': 'city',
  Amorina: 'city',
  Arthaus: 'city',
  'Bellas Artes': 'city',
  'Biblioteca Nacional': 'city',
  'Biblioteca del Congreso': 'city',
  CCK: 'city',
  Cacodelphia: 'city',
  'Casa del Bicentenario': 'city',
  'Centro Cultural 25 de Mayo': 'city',
  'Centro Cultural Borges': 'city',
  'Centro Cultural Recoleta': 'city',
  'Cine Cosmos': 'city',
  'Cine Gaumont': 'city',
  'Cine Lorca': 'city',
  'Cinema Club Palermo': 'city',
  'Cinema Club Recoleta': 'city',
  'Filo Cine': 'city',
  'Hasta Trilce': 'city',
  MALBA: 'city',
  'Sala Lugones': 'city',
  'Sala Lúcida': 'city',
  'Cine York': 'north',
  'Centro Cultural Munro': 'north',
  Lumiton: 'north',
  'Cinema Club Lomas de Zamora': 'south',
};

/**
 * Where each of the cinemas is. A cinema name is data from outside: it is looked up only among
 * the table's own keys, and the places are defined as own keys, so a name such as "__proto__"
 * or "constructor" is one more cinema and not a key every object already has.
 */
export function placesOf(cinemas: Iterable<string>): Record<string, Place> {
  return Object.fromEntries(
    [...cinemas].map((cinema) => [
      cinema,
      { city: BUENOS_AIRES, zone: (Object.hasOwn(ZONE_OF, cinema) && ZONE_OF[cinema]) || null },
    ]),
  );
}
