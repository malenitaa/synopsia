// Where each cinema the sources list is, written by hand: no source says which zone of Greater
// Buenos Aires a cinema is in. In the city, the area is the official neighborhood of its address;
// outside it, the town, or the district when the town is not certain. A cinema missing here is
// placed in Buenos Aires, the only city the sources cover, with nothing else, so it shows only
// when the whole city is picked; one is added here when its address is known.
import type { Place, Zone } from '#domain/showtimes.ts';

const BUENOS_AIRES = 'Buenos Aires';

const PLACE_OF: Record<string, [zone: Zone, area: string | null]> = {
  // Atlas
  'Atlas Alcorta': ['city', 'Palermo'],
  'Atlas Caballito': ['city', 'Caballito'],
  'Atlas Flores': ['city', 'Flores'],
  'Atlas Liniers': ['city', 'Liniers'],
  'Atlas Patio Bullrich': ['city', 'Retiro'],
  'Atlas Nordelta': ['north', 'Nordelta'],
  'Atlas Catán': ['west', 'González Catán'],
  // Cinemark Hoyts, as our own file names them
  'Cinemark Hoyts Abasto': ['city', 'Balvanera'],
  'Cinemark Hoyts Caballito': ['city', 'Caballito'],
  'Cinemark Hoyts DOT': ['city', 'Saavedra'],
  'Cinemark Hoyts Palermo': ['city', 'Palermo'],
  'Cinemark Hoyts Parque Brown': ['city', 'Villa Lugano'],
  'Cinemark Hoyts Puerto Madero': ['city', 'Puerto Madero'],
  'Cinemark Hoyts Malvinas Argentinas': ['north', 'Malvinas Argentinas'],
  'Cinemark Hoyts Soleil': ['north', 'San Isidro'],
  'Cinemark Hoyts Tortugas': ['north', 'Tortuguitas'],
  'Cinemark Hoyts Unicenter': ['north', 'Martínez'],
  'Cinemark Hoyts Moreno': ['west', 'Moreno'],
  'Cinemark Hoyts Moron': ['west', 'Morón'],
  'Cinemark Hoyts San Justo': ['west', 'San Justo'],
  'Cinemark Hoyts Alto Avellaneda': ['south', 'Avellaneda'],
  'Cinemark Hoyts Quilmes': ['south', 'Quilmes'],
  'Cinemark Hoyts Temperley': ['south', 'Temperley'],
  // Showcase, as our own file names them
  'Showcase Haedo': ['west', 'Haedo'],
  'Showcase Norcenter': ['north', 'Vicente López'],
  'Showcase IMAX Theatre (Norcenter)': ['north', 'Vicente López'],
  'Showcase Quilmes': ['south', 'Quilmes'],
  // The names Sitedigo uses
  'Hoyts Abasto': ['city', 'Balvanera'],
  'Hoyts Dot': ['city', 'Saavedra'],
  'Cinemark Caballito': ['city', 'Caballito'],
  'Cinemark Palermo': ['city', 'Palermo'],
  'Cinemark Puerto Madero': ['city', 'Puerto Madero'],
  'Multiplex Belgrano': ['city', 'Belgrano'],
  'Multiplex Lavalle': ['city', 'San Nicolás'],
  'Multiplex Pilar': ['north', 'Pilar'],
  'Multiplex Canning': ['south', 'Canning'],
  'Cinépolis Recoleta': ['city', 'Recoleta'],
  'Cinépolis Houssay': ['city', 'Recoleta'],
  'Showcase Belgrano': ['city', 'Belgrano'],
  Amorina: ['city', 'Villa Urquiza'],
  Arthaus: ['city', 'San Nicolás'],
  'Bellas Artes': ['city', 'Recoleta'],
  'Biblioteca Nacional': ['city', 'Recoleta'],
  'Biblioteca del Congreso': ['city', 'Balvanera'],
  CCK: ['city', 'San Nicolás'],
  Cacodelphia: ['city', 'San Nicolás'],
  'Casa del Bicentenario': ['city', 'Recoleta'],
  'Centro Cultural 25 de Mayo': ['city', 'Villa Urquiza'],
  'Centro Cultural Borges': ['city', 'San Nicolás'],
  'Centro Cultural Recoleta': ['city', 'Recoleta'],
  'Cine Cosmos': ['city', 'Balvanera'],
  'Cine Gaumont': ['city', 'San Nicolás'],
  'Cine Lorca': ['city', 'San Nicolás'],
  'Cinema Club Palermo': ['city', 'Palermo'],
  'Cinema Club Recoleta': ['city', 'Recoleta'],
  'Filo Cine': ['city', null],
  'Hasta Trilce': ['city', 'Almagro'],
  MALBA: ['city', 'Palermo'],
  'Sala Lugones': ['city', 'San Nicolás'],
  'Sala Lúcida': ['city', 'Saavedra'],
  'Cine York': ['north', 'Olivos'],
  'Centro Cultural Munro': ['north', 'Munro'],
  Lumiton: ['north', 'Munro'],
  'Cinema Club Lomas de Zamora': ['south', 'Lomas de Zamora'],
};

/**
 * Where each of the cinemas is. A cinema name is data from outside: it is looked up only among
 * the table's own keys, and the places are defined as own keys, so a name such as "__proto__"
 * or "constructor" is one more cinema and not a key every object already has.
 */
export function placesOf(cinemas: Iterable<string>): Record<string, Place> {
  return Object.fromEntries(
    [...cinemas].map((cinema) => {
      const [zone, area] = (Object.hasOwn(PLACE_OF, cinema) && PLACE_OF[cinema]) || [null, null];
      return [cinema, { city: BUENOS_AIRES, zone, area }];
    }),
  );
}
