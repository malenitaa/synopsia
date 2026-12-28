import type { Kind } from '#domain/taste-profile.ts';
import type { Messages } from './en.ts';

// The Spanish catalog, in the Spanish of Buenos Aires: vos for one person, ustedes for two.
// Export and watchlist stay as Letterboxd names them, and so do the labels of its screens.
const HOW_TO_EXPORT =
  'Exportalo desde letterboxd.com: en Settings, la pestaña Data, el botón Export your data. Subí el zip que se descarga, o la carpeta si tu navegador lo descomprimió.';
const HOW_TO_EXPORT_IMDB =
  'Exportalo desde imdb.com: en Your ratings, la opción Export, y después descargá el archivo desde la página de exports. Subí ese CSV tal cual.';
const HOW_TO_GET_A_CODE =
  'Hay que armarlo de nuevo: pedile a la otra persona que lo vuelva a generar desde synopsia y te lo mande entero.';

const decimal = (value: number, digits?: number) =>
  (digits === undefined ? String(value) : value.toFixed(digits)).replace('.', ',');
// One decimal, and none when it is whole: 4,2 and 5.
const stars = (value: number) => decimal(Math.round(value * 10) / 10);
// 3.865: a dot every three digits.
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const films = (n: number) => `${thousands(n)} ${n === 1 ? 'película' : 'películas'}`;
const watched = (n: number) => `${thousands(n)} ${n === 1 ? 'vista' : 'vistas'}`;
// "y" turns into "e" before a name that starts with the sound of i: Isabel, Íñigo, Hilda, Yvonne.
const and = (name: string) => (/^(h?[ií](?!e)|y(?![aeiouáéíóú]))/i.test(name) ? 'e' : 'y');
const joined = (names: string[]) => {
  const last = names.at(-1) ?? '';
  return names.length < 2 ? last : `${names.slice(0, -1).join(', ')} ${and(last)} ${last}`;
};
const percent = (share: number) => `${Math.round(100 * share)}%`;
// Shares of people can be small: below 1% they keep one decimal, and nothing reads as 0%.
const fine = (share: number) =>
  share >= 0.01 ? percent(share) : `${decimal(Math.max(0.1, Math.round(1000 * share) / 10), 1)}%`;
const ratings = (n: number) => `${thousands(n)} ${n === 1 ? 'puntaje' : 'puntajes'}`;

export const es: Messages = {
  numbers: { count: thousands, stars },
  nav: {
    label: 'Herramientas',
    import: 'Traer mi export',
    dice: 'Tirar el dado',
    compare: 'Comparar con alguien',
    code: 'Mi código de perfil',
    group: 'Elegir en grupo',
    recommendations: 'Qué ver después',
    similar: 'Películas parecidas',
    showtimes: 'Cartelera',
  },
  home: {
    pageTitle: 'synopsia · Herramientas de cine con tu propio export',
    metaDescription:
      'Compará tu gusto de cine con el de alguien, recibí recomendaciones y elegí qué ver, con tu export de Letterboxd o IMDb. Sin cuenta, y el archivo no se sube.',
    ticket: {
      stackLabel: 'Una entrada por herramienta',
      club: 'Cineclub',
      bring: 'Traés',
      get: 'Te llevás',
      stub: 'Talón',
      tear: 'Cortá para ver',
      open: 'Abrir',
    },
    tickets: {
      dice: {
        line1: '¿No te decidís?',
        line2: 'Tirá el dado.',
        admit: 'Vale por uno',
        bring: 'Tu watchlist',
        get: 'Una película al azar',
        revealLabel: 'Esta noche',
        revealBig: '?',
        revealSmall: 'Una película al azar de tu watchlist',
      },
      compare: {
        line1: '¿Qué tanto',
        line2: 'coinciden?',
        admit: 'Vale por dos',
        bring: 'Tu export y su código',
        get: 'En qué coinciden y en qué chocan',
        revealLabel: 'Resultado',
        revealBig: '58%',
        revealSmall: 'entre 43% y 72%',
      },
      code: {
        line1: 'Tu gusto,',
        line2: 'en un código.',
        admit: 'Vale por uno',
        bring: 'Tu export',
        get: 'Un código para compartir',
        revealLabel: 'Vos elegís',
        revealBig: '#',
        revealSmall: 'Solo la watchlist, o el historial con puntajes',
      },
      group: {
        line1: '¿Quién elige',
        line2: 'esta noche?',
        admit: 'Vale por 2 a 6',
        bring: 'Un código de perfil cada uno',
        get: 'Películas en varias watchlists',
        revealLabel: 'Grupo de',
        revealBig: '2–6',
        revealSmall: 'Primero, las que quiere ver más gente',
      },
      recommendations: {
        line1: 'Tu próxima',
        line2: 'favorita.',
        admit: 'Vale por uno',
        bring: 'Tus puntajes',
        get: 'Predicciones con un rango',
        revealLabel: 'Predicción',
        revealBig: '4,2★',
        revealSmall: 'entre 3,1★ y 5★',
      },
      similar: {
        line1: 'Más como',
        line2: 'esa.',
        admit: 'Vale por uno',
        bring: 'Una película que elegís',
        get: 'Películas cercanas',
        revealLabel: 'Cerca de esa',
        revealBig: '≈',
        revealSmall: 'Con el motivo, en palabras',
      },
      showtimes: {
        line1: '¿Salís?',
        line2: 'Mirá qué dan.',
        admit: 'Vale por uno',
        bring: 'Nada, o tu export',
        get: 'La cartelera de Buenos Aires',
        revealLabel: 'Esta semana',
        revealBig: '7',
        revealSmall: 'días de funciones, por cine y horario',
      },
    },
    intro:
      'Compará tu gusto con el de alguien, recibí recomendaciones y elegí qué ver. Tu export se lee en tu navegador y no se sube nunca.',
    startHeading: 'Cómo empezar',
    steps: [
      'En letterboxd.com, andá a Settings, después a la pestaña Data, y apretá Export your data. Se descarga un zip.',
      'Traé ese zip acá. Queda en tu navegador.',
      'Elegí una herramienta.',
    ],
    toolsHeading: 'Las herramientas',
    tools: {
      dice: 'una película al azar de tu watchlist, para cuando no te decidís.',
      compare:
        'qué tan compatibles son, con las películas en las que coinciden y en las que chocan.',
      code: 'un texto con tu watchlist o tu historial, para pasárselo a alguien y que se compare con vos.',
      group: 'las películas que están en la watchlist de más de una persona del grupo.',
      recommendations:
        'películas que no viste y que tu gusto predice que te van a gustar, cada una con un rango en estrellas.',
      similar: 'películas parecidas a una que amás, con lo que tienen en común.',
      showtimes:
        'qué dan esta semana en los cines de Buenos Aires; con tu export, en el orden que predice tu gusto.',
    },
  },
  share: {
    headline: 'Herramientas de cine con tu propio export de Letterboxd',
    imageAlt: 'synopsia: herramientas de cine con tu propio export de Letterboxd',
  },
  footer: { notAffiliated: 'synopsia no está afiliada a Letterboxd.', privacy: 'Privacidad' },
  error: {
    kicker: (status: number) => `Anulada · ${status}`,
    notFound: {
      pageTitle: 'Esa página no existe · synopsia',
      heading: 'Esa página no existe',
      body: 'En esta dirección no dan nada. Puede que el link se haya cortado en el camino, o que la página se haya mudado.',
    },
    failed: {
      pageTitle: 'Algo falló · synopsia',
      heading: 'Algo falló',
      body: 'No se pudo mostrar la página. Es de nuestro lado, no del tuyo: probá de nuevo en un rato.',
    },
    home: 'Volver a las entradas',
  },
  privacy: {
    pageTitle: 'Privacidad · synopsia',
    metaDescription:
      'Qué hace synopsia con tu export de Letterboxd: se lee en tu navegador, no se sube nunca y no se guarda nada sobre vos.',
    heading: 'Privacidad',
    intro:
      'synopsia funciona con el export que descargás de Letterboxd. Esta página cuenta qué pasa con él, en palabras simples.',
    inBrowserHeading: 'Lo que queda en tu navegador',
    inBrowser: [
      'Tu export se lee en tu navegador. El archivo no se sube nunca.',
      'Tus puntajes, tus likes, las veces que volviste a ver una película y las fechas del diario nunca salen de tu navegador. La compatibilidad, las recomendaciones y cada comparación se calculan ahí.',
      'Tu historial vive en la memoria de la pestaña. Si la recargás o la cerrás, se va.',
    ],
    toServerHeading: 'Lo que llega a nuestro servidor',
    toServer: [
      'Los títulos y años de tus películas, y de las que trae un export o un código que abrís para comparar o para elegir en grupo, para encontrarlas en el catálogo de películas, y de un export de IMDb el id que IMDb le da a cada una. Nada más va con ellos: un pedido que lleva un puntaje o un nombre de usuario se rechaza.',
      'El id de catálogo de la película que elegís en Películas parecidas, el de la que elige el dado y los de las tres opciones de un grupo, para mostrar sus directores, su póster y su sinopsis, y los de las pocas películas que una comparación muestra con póster. Nuestro servidor le pide el póster a TMDB; tu navegador nunca.',
      'Cuando comparás, los ids de Wikidata de los directores y el elenco que se muestran, para traer sus nombres. Salen de las películas que ya se buscaron en el catálogo, y ningún puntaje va con ellos.',
      'Los datos de referencia son los mismos para cualquiera que entra: el pedido que los trae no lleva nada sobre vos.',
      'La cartelera también es la misma para cualquiera que entra: nuestro servidor la lee de un archivo que armamos con lo que publican los cines, y el pedido que la trae no lleva nada sobre vos. El orden según tu gusto se calcula en tu navegador.',
      'Un nombre de usuario de Letterboxd que das para comparar: el servidor lee de Letterboxd las películas, los puntajes y los likes de ese perfil público, y no los guarda, ni siquiera en un caché. Para que nadie lo use para leer Letterboxd en cantidad, cuenta cuántas páginas pide cada dirección, y se olvida de la cuenta a los diez minutos.',
    ],
    neverHeading: 'Lo que nunca se guarda',
    never: [
      'Nuestro código no guarda ni registra lo que le piden: ni títulos, ni puntajes, ni nombres de usuario. Si algo falla, anota qué tipo de error fue y en qué parte del código pasó, nunca con qué estaba trabajando.',
      'No hay cuentas, ni publicidad, ni analíticas.',
    ],
    codeHeading: 'Códigos de perfil',
    code: 'Un código de perfil lleva tu watchlist, o tu historial con puntajes si así lo elegís, adentro del código mismo. Ves qué lleva antes de compartirlo, y quien lo recibe puede leerlo. Nunca pasa por nuestro servidor.',
    linksHeading: 'Los links que salen del sitio',
    links:
      'Algunos links abren otro sitio, y solo si los apretás. Dónde verla, en Películas parecidas, abre Dónde ver con el id que TMDB le da a esa película. En la cartelera, los links abren el sitio de un cine, en la página de la película que elegiste o en la de inicio. En Traer mi export, uno abre la página de export de Letterboxd. Con ellos no va nada sobre vos ni sobre tu historial, aunque el sitio que abrís ve la dirección de tu conexión, como con cualquier link.',
    hostHeading: 'El alojamiento',
    host: 'El sitio está alojado en Vercel. Como cualquier servicio de alojamiento web, procesa datos técnicos de cada pedido, como la dirección IP y la dirección de la página pedida, para entregar la página.',
    dataHeading: 'De dónde salen los datos de referencia',
    data: 'Los datos de las películas salen de Wikidata. La población de referencia sale de puntajes de MovieLens, que son anónimos y no son sobre vos. synopsia lee un perfil público de Letterboxd solo cuando das su nombre de usuario para comparar; el resto funciona con el export que traés. Los pósters, las sinopsis y las fotos de personas salen de TMDB. Este producto usa la API de TMDB pero no está avalado ni certificado por TMDB.',
  },
  import: {
    pageTitle: 'Importá tu export de Letterboxd o IMDb · synopsia',
    metaDescription:
      'Traé tu export de Letterboxd o de IMDb a synopsia. El zip se lee en tu navegador, no se sube nunca y no hace falta una cuenta.',
    heading: 'Traé tu export de Letterboxd',
    intro: 'Se lee en tu teléfono o tu computadora. No se sube a ningún lado.',
    exportLink: 'Abrir la página de export en Letterboxd',
    fileLabel: 'El zip de Letterboxd que descargaste, o el CSV de puntajes que exporta IMDb',
    fileOrCodeLabel:
      'Su zip de Letterboxd, el CSV de puntajes que exporta IMDb, o el archivo de código que te mandó',
    dropHint: 'Elegilo, o soltalo acá',
    folderLink: 'O elegí la carpeta descomprimida',
    watched: 'Vistas',
    rated: 'Puntuadas',
    liked: 'Con like',
    rewatches: 'Vistas de nuevo',
    inWatchlist: 'En tu watchlist',
    errors: {
      unreadableFile: (file: string) =>
        `No pudimos leer ${file} porque a un campo le faltan las comillas de cierre. Volvé a exportar el archivo e intentá de nuevo.`,
      unreadableZip: `No pudimos abrir el zip. Puede estar incompleto o no ser un zip. ${HOW_TO_EXPORT}`,
      notAnExport: `No encontramos watched.csv, así que no parece un export de Letterboxd. ${HOW_TO_EXPORT}`,
      missingColumns: (file: string, columns: string) =>
        `A ${file} le faltan las columnas ${columns}. Puede que Letterboxd haya cambiado el formato, o que alguien haya editado el archivo. ${HOW_TO_EXPORT}`,
      invalidValue: (file: string, row: number, column: string) =>
        `En ${file}, fila ${row}, la columna ${column} tiene un valor que no esperábamos. ${HOW_TO_EXPORT}`,
      imdbMissingColumns: (columns: string) =>
        `Al archivo le faltan las columnas ${columns}, así que no parece el de puntajes que exporta IMDb. ${HOW_TO_EXPORT_IMDB}`,
      imdbUnreadable: `No pudimos leer el archivo porque a un campo le faltan las comillas de cierre. Puede estar incompleto. ${HOW_TO_EXPORT_IMDB}`,
      imdbInvalidValue: (row: number, column: string) =>
        `En la fila ${row}, la columna ${column} tiene un valor que no esperábamos. ${HOW_TO_EXPORT_IMDB}`,
      missingFiles: (files: string) =>
        `Faltan algunos archivos del export: ${files}. Si se eligen de a uno quedan afuera los que están en una carpeta propia, así que traé el zip tal como lo descargaste, o elegí o soltá la carpeta descomprimida entera.`,
      unknownFile:
        'No podemos leer ese archivo. Este campo recibe el export de Letterboxd (el zip o su carpeta descomprimida) o el CSV de puntajes que exporta IMDb.',
      unknownFileOrCode:
        'No podemos leer ese archivo. Este campo recibe el export de Letterboxd (el zip o su carpeta descomprimida), el CSV de puntajes que exporta IMDb, o un archivo de código de perfil de synopsia.',
      severalExports:
        'Eso es más de un export a la vez. Traé uno: el zip o la carpeta de Letterboxd, el CSV de puntajes de IMDb, o un código.',
    },
  },
  dice: {
    pageTitle: 'Película al azar de tu watchlist de Letterboxd · synopsia',
    metaDescription:
      'Tirá el dado sobre tu watchlist de Letterboxd: una película al azar para ver esta noche, para cuando no te decidís.',
    heading: 'Tirar el dado',
    needExport: 'Para elegir de tu watchlist, primero traé tu export de Letterboxd.',
    intro: (n: number) =>
      n === 1
        ? 'La única película de tu watchlist.'
        : `Una película al azar entre las ${thousands(n)} de tu watchlist.`,
    roll: 'Tirar el dado',
    rollAgain: 'Tirar de nuevo',
    tonight: 'Esta noche',
    directedBy: (names: string) => `Dirigida por ${names}`,
    posterAlt: (title: string) => `Póster de ${title}`,
    emptyWatchlist:
      'Tu watchlist está vacía. Agregá películas a tu watchlist en Letterboxd, descargá el export de nuevo y traelo otra vez.',
  },
  similar: {
    pageTitle: 'Películas parecidas a una que te gusta · synopsia',
    metaDescription:
      'Encontrá películas parecidas a una que amás: las que puntúa igual la gente que la puntuó, con lo que tienen en común.',
    heading: 'Películas parecidas',
    intro: (outOf: number) =>
      `Elegí una película que amás, entre las ${thousands(outOf)} más puntuadas de la población de referencia: estas son las que la gente que la puntuó puntúa igual, y lo que tienen en común.`,
    search: 'Título de la película',
    noMatch: 'Ninguna de esas películas tiene ese título.',
    similarTo: 'Parecidas a',
    openForWhy: 'Abrí una película para ver por qué está acá.',
    none: 'Ninguna película se parece lo suficiente a esta.',
    whereToWatch: 'Dónde verla',
    whereToWatchLabel: (film: string) => `Dónde ver ${film}, en Dónde ver, en una pestaña nueva`,
    agreement: (agreed: number) => percent(agreed),
    ratedBoth: (people: number) => `${thousands(people)} puntuaron las dos`,
    agreed: (agreed: number) => `Al ${percent(agreed)} le gustaron las dos, o ninguna`,
    tag: (kind: Kind, name: string) => (kind === 'decades' ? `Años ${name}` : name),
    shared: (kind: Kind, ...names: string[]) => {
      const list = joined(names);
      if (kind === 'directors') return `Dirigidas por ${list}`;
      if (kind === 'composers') return `Música de ${list}`;
      if (kind === 'cast') return `Con ${list}`;
      if (kind === 'genres') return `Género: ${list}`;
      if (kind === 'countries') return `País: ${list}`;
      return `Las dos son de la década de ${list}`;
    },
    loading: 'Buscando películas parecidas…',
    unavailable:
      'Las películas parecidas no están disponibles en este momento: necesitan el catálogo de películas y la población de referencia, y no se pudo llegar a alguno de los dos.',
  },
  recommendations: {
    pageTitle: 'Qué película ver después, según tus puntajes · synopsia',
    metaDescription:
      'Recomendaciones de películas a partir de tus puntajes de Letterboxd: las que no viste y tu gusto predice que te van a gustar, con un rango en estrellas.',
    heading: 'Qué ver después',
    needExport: 'Para recibir recomendaciones, primero traé tu export de Letterboxd.',
    intro: (outOf: number) =>
      `Películas que no viste, entre las ${thousands(outOf)} más puntuadas de la población de referencia: las que tu perfil de gusto predice que más te van a gustar.`,
    range:
      'Cada rango es donde caerían 9 de cada 10 de tus puntajes para esa película: una sola película es difícil de predecir.',
    predicted: (estimate: number, low: number, high: number) =>
      `Cerca de ${stars(estimate)}★, entre ${stars(low)}★ y ${stars(high)}★`,
    noRatings:
      'Tus puntajes son todos iguales, o no hay puntajes, así que las predicciones se muestran en orden y sin estrellas.',
    loading: 'Calculando tus recomendaciones…',
    unavailable:
      'Las recomendaciones no están disponibles en este momento: necesitan el catálogo de películas y la población de referencia, y no se pudo llegar a alguno de los dos.',
  },
  showtimes: {
    pageTitle: 'Cartelera de cine de Buenos Aires · synopsia',
    metaDescription:
      'Las películas en cartel esta semana en los cines de Buenos Aires, con cine, día y horario de cada función, en el orden que predicen tus puntajes de Letterboxd.',
    heading: 'Qué dan en Buenos Aires',
    creditBefore: 'Cartelera de ',
    creditSeparator: (i: number, n: number) => (i === 0 ? '' : i === n - 1 ? ' y ' : ', '),
    creditAfter: (updated: string) =>
      `, actualizada el ${updated}. Confirmá el horario con el cine antes de ir.`,
    orderedHeading: 'En el orden en que te gustarían',
    ordered:
      'En el orden en que tu perfil de gusto predice que te van a gustar, cada una con el rango donde caería tu puntaje.',
    noRatings:
      'Tus puntajes son todos iguales, o no hay puntajes, así que no se pueden mostrar rangos de estrellas.',
    needExport:
      'Traé tu export de Letterboxd para verlas en el orden en que tu gusto predice que te van a gustar.',
    orderUnavailable:
      'El orden según tu gusto no está disponible en este momento, así que se muestran por título: necesita el catálogo de películas y la población de referencia, y no se pudo llegar a alguno de los dos.',
    alsoOnHeading: 'También en cartel',
    alsoOn:
      'Películas que ya viste, o que no pudimos encontrar en nuestro catálogo, así que no hay predicción para ellas.',
    range: (low: number, high: number) => `${stars(low)} a ${stars(high)}`,
    estimate: (estimate: number) => `${stars(estimate)}★`,
    more: (n: number) => (n === 0 ? 'La única' : `+${thousands(n)} más`),
    dayLabel: 'Día',
    anyDay: 'Cualquier día',
    pickScreening: 'Elegí una función',
    ticket: 'Tu salida',
    buy: 'Comprar en el sitio del cine',
    close: 'Cerrar',
    today: 'Hoy',
    city: 'Ciudad',
    area: 'Barrio o localidad',
    everywhere: (city: string) => `Todo ${city}`,
    parts: {
      city: 'Capital Federal',
      around: 'Gran Buenos Aires',
    },
    wholePart: {
      city: 'Toda la Capital',
      around: 'Todo Gran Buenos Aires',
    },
    nothingHere: 'No dan nada con ese día y ese lugar. Elegí otro día u otro lugar.',
    // Without the comma after the weekday: the time that follows brings its own.
    day: (day: string) =>
      new Date(`${day}T12:00:00Z`)
        .toLocaleDateString('es-AR', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          timeZone: 'UTC',
        })
        .replace(',', ''),
    missing: (...cinemas: string[]) =>
      `Esta vez la fuente no pudo leer toda la cartelera de ${joined(cinemas)}, así que pueden faltar algunas de sus películas.`,
    nothingOn: 'La fuente no tiene funciones para estos días.',
    ordering: 'Calculando el orden según tu gusto…',
    loading: 'Leyendo la cartelera…',
    unavailable: 'No pudimos leer la cartelera en este momento.',
    pickAmongFilms: 'Igual podés elegir entre películas sueltas:',
  },
  compare: {
    pageTitle: 'Compatibilidad en Letterboxd: compará gustos · synopsia',
    metaDescription:
      '¿Qué tan compatible es tu gusto de cine con el de otra persona? Compará dos perfiles de Letterboxd: las películas en las que coinciden y en las que chocan.',
    heading: 'Comparar con alguien',
    intro:
      'Necesitás tu export y el de la otra persona, o el código de perfil que te mande. Se leen acá y no se suben a ningún lado.',
    you: 'Vos',
    other: 'La otra persona',
    yoursReady: (n: number) => `Tu historial ya está: ${watched(n)}.`,
    theirsReady: (n: number) => `Su historial ya está: ${watched(n)}.`,
    orYourUsername: 'O tu nombre de usuario de Letterboxd. synopsia lee tu perfil público por vos.',
    yourUsernameLabel: 'Tu nombre de usuario de Letterboxd',
    readYourUsername: 'Leer mi perfil',
    readingYourUsername: 'Leyendo tu perfil público de Letterboxd…',
    orTheirUsername:
      'O su nombre de usuario de Letterboxd. synopsia lee su perfil público por vos.',
    usernameLabel: 'Su nombre de usuario de Letterboxd',
    readUsername: 'Leer su perfil',
    readingUsername: 'Leyendo su perfil público de Letterboxd…',
    letterboxd: {
      invalidUsername:
        'Eso no es un nombre de usuario de Letterboxd. Es el nombre que aparece en el link del perfil, como en letterboxd.com/el-nombre/.',
      noSuchProfile: 'No hay un perfil de Letterboxd con ese nombre de usuario.',
      unreadable:
        'No se pudo leer ese perfil de Letterboxd. Puede ser privado, o puede que no se llegue a Letterboxd en este momento. Con un export funciona igual.',
      noFilms: 'Ese perfil no tiene películas para leer, o es privado.',
    },
    watchlistOnlyCode:
      'Ese código solo lleva la watchlist. Para comparar hace falta uno con historial: pedile que lo arme eligiendo "Mi historial con puntajes".',
    whatYouWatched: 'Lo que vieron',
    onlyYou: 'Solo vos',
    both: 'Las dos personas',
    onlyOther: 'Solo la otra persona',
    ofRatedByBoth: (n: number) =>
      n === 1
        ? 'De la única película que puntuaron las dos personas'
        : `De las ${thousands(n)} que puntuaron las dos personas`,
    compatibilityHeading: 'Su compatibilidad',
    compatibilityValue: (estimate: number) => percent(estimate),
    compatibilityInterval: (low: number, high: number) =>
      `Intervalo del 90%: ${percent(low)} a ${percent(high)}.`,
    compatibilityMeaning:
      'La probabilidad de que, ante una película que vean las dos personas, a ambas les guste más de lo que les suele gustar una película, o a ambas menos.',
    compatibilityLoading: 'Calculando su compatibilidad…',
    compatibilityUnavailable:
      'La compatibilidad no está disponible en este momento: necesita el catálogo de películas y la población de referencia, y no se pudo llegar a alguno de los dos. El resto de la comparación no los necesita.',
    amongPairs: (share: number, low: number, high: number) =>
      Math.round(100 * low) === Math.round(100 * high)
        ? `Más compatibles que el ${percent(share)} de los pares.`
        : `Más compatibles que el ${percent(share)} de los pares: en algún punto entre ${percent(low)} y ${percent(high)}.`,
    pair: {
      heading: 'Como pareja de película',
      between: 'En algún punto entre estas dos:',
      tooSoon:
        'Todavía es pronto para decir qué pareja de película son: hacen falta más películas que hayan visto las dos personas.',
      bands: {
        enemies: {
          who: 'Oliver y Barbara Rose',
          film: 'The War of the Roses',
          year: 1989,
          how: 'Se destrozan.',
        },
        rivals: {
          who: 'Salieri y Mozart',
          film: 'Amadeus',
          year: 1984,
          how: 'Rivales, cada uno convencido de que el otro se equivoca.',
        },
        eitherWay: {
          who: 'Harry y Sally',
          film: 'When Harry Met Sally…',
          year: 1989,
          how: 'Discuten por todo, y aun así podría funcionar.',
        },
        friends: {
          who: 'Woody y Buzz',
          film: 'Toy Story',
          year: 1995,
          how: 'Amigos, después de algún roce.',
        },
        inseparable: {
          who: 'Frodo y Sam',
          film: 'The Lord of the Rings',
          year: 2001,
          how: 'Inseparables.',
        },
      },
    },
    matches: {
      heading: 'Lo que tienen en común',
      intro:
        'Los directores y el elenco cuyas películas cada persona puntuó por encima de su propio promedio, tres veces o más. Cuenta películas: que te gusten las películas en las que alguien trabaja no es lo mismo que te guste esa persona.',
      directors: 'Dirección',
      cast: 'Elenco',
      films: (a: number, b: number) =>
        `${thousands(a)} de tus películas y ${thousands(b)} de las suyas, cada una puntuada por encima del propio promedio.`,
      share: (share: number, low: number, high: number) =>
        fine(low) === fine(high)
          ? `El ${fine(share)} de la gente tiene tres o más de sus películas puntuadas así de alto.`
          : `El ${fine(share)} de la gente tiene tres o más de sus películas puntuadas así de alto: entre ${fine(low)} y ${fine(high)}.`,
      below: (share: number) =>
        `Menos del ${fine(share)} de la gente tiene tres o más de sus películas puntuadas así de alto.`,
      yours: 'tuyas',
      theirs: 'suyas',
      seeFilms: 'Ver las películas',
      turnBack: 'Dar vuelta',
      filmsNote: 'Las películas que cada persona puntuó por encima de su propio promedio.',
      yourFilms: 'Tuyas',
      theirFilms: 'Suyas',
      shareShort: (share: number) => `${fine(share)} de la gente`,
      belowShort: (share: number) => `Menos del ${fine(share)} de la gente`,
      none: 'Todavía no hay nadie, en dirección o elenco, con tres o más películas que cada persona haya puntuado por encima de su propio promedio.',
      unavailable:
        'En este momento no se puede mostrar qué tan común es cada uno: no se pudo llegar a la tabla de personas de referencia.',
      sideBySide: 'Lado a lado',
      sideBySideIntro:
        'Para cada persona, quien dirige y quien actúa en más películas puntuadas por encima del propio promedio.',
      you: 'Vos',
      them: 'La otra persona',
      director: 'Dirección',
      actor: 'Actor o actriz',
      favoriteFilms: (n: number) => films(n),
      noFavorite: 'Nadie con tres o más todavía',
    },
    bridge: {
      heading: 'Películas puente',
      intro: 'Para cada persona, una favorita de la otra que no vio y que probablemente le guste.',
      forYou: 'Para vos',
      forThem: 'Para la otra persona',
      noneForYou: 'No hay una película puente para sugerirte todavía.',
      noneForThem: 'No hay una película puente para sugerirle a la otra persona todavía.',
      yours: (estimate: number, low: number, high: number) =>
        `Una de tus favoritas. Probablemente le ponga cerca de ${stars(estimate)}★, entre ${stars(low)}★ y ${stars(high)}★.`,
      theirs: (estimate: number, low: number, high: number) =>
        `Una de sus favoritas. Probablemente le pongas cerca de ${stars(estimate)}★, entre ${stars(low)}★ y ${stars(high)}★.`,
      yoursUnrated: 'Una de tus favoritas, y su gusto dice que le gustaría.',
      theirsUnrated: 'Una de sus favoritas, y tu gusto dice que te gustaría.',
    },
    youHigher: 'Vos puntuaste más alto',
    same: 'Pusieron lo mismo',
    otherHigher: 'La otra persona puntuó más alto',
    countsNote:
      'Esto cuenta las estrellas tal como se pusieron. Si una de las dos personas siempre puntúa más alto, es su manera de usar las estrellas, no una diferencia de gusto. Las listas de abajo leen cada puntaje contra el promedio de quien lo puso.',
    film: 'Película',
    agreeHeading: 'En qué coinciden',
    noAgreements:
      'Todavía no hay películas que las dos personas hayan puntuado por encima de su propio promedio.',
    clashHeading: 'En qué chocan',
    noClashes: 'Sin choques: ninguna película que a una persona le gustó y a la otra no.',
    mustWatch: 'Para ver sí o sí',
    yourFavorites: 'Tus favoritas que la otra persona no vio',
    theirFavorites: 'Sus favoritas que vos no viste',
    noneOfYours:
      'No hay favoritas sin ver para mostrar. Son películas que te gustaron o puntuaste por encima de tu propio promedio.',
    noneOfTheirs:
      'No hay favoritas sin ver para mostrar. Son películas que le gustaron o puntuó por encima de su propio promedio.',
    noCatalog:
      'No se pudo llegar al catálogo de películas, así que esta comparación usa solo las películas que vieron las dos personas.',
  },
  recognition: {
    looking: 'Buscando tus películas en el catálogo.',
    summary: (recognized: number, total: number) =>
      `Reconocimos ${thousands(recognized)} de tus ${films(total)}.`,
    ambiguous: (n: number) =>
      `${films(n)} ${n === 1 ? 'comparte' : 'comparten'} título y año con otra, así que por ahora ${n === 1 ? 'la' : 'las'} dejamos aparte.`,
    unrecognized: (n: number) => `${films(n)} que no reconocimos`,
    unrecognizedNote:
      'Igual cuentan para el dado, la elección en grupo y la comparación. Van a faltar donde se usen directores, elenco o géneros.',
    unavailable:
      'No pudimos llegar al catálogo de películas. El dado, la elección en grupo y la comparación siguen funcionando con tus películas. Lo que necesita directores, elenco o géneros va a faltar hasta que vuelva.',
  },
  code: {
    pageTitle: 'Compartí tu gusto de cine con un código · synopsia',
    metaDescription:
      'Convertí tu watchlist o tu historial de Letterboxd en un código de perfil para pasarle a alguien, y que compare su gusto con el tuyo.',
    heading: 'Tu código de perfil',
    needExport: 'Para armar tu código, primero traé tu export de Letterboxd.',
    intro:
      'Es un texto que le das a quien quieras. Se arma acá y no pasa por nuestro servidor. Quien lo recibe ve lo que lleva, y al abrirlo se buscan los títulos de sus películas en nuestro catálogo, nunca los puntajes.',
    whatToShare: 'Qué querés compartir',
    watchlistOnly: 'Solo mi watchlist, para elegir qué ver en grupo',
    withHistory: 'Mi historial con puntajes, para que comparen su gusto con el mío',
    watchlistOnlyContents: (inWatchlist: number) =>
      `Este código lleva tu watchlist (${films(inWatchlist)}). No lleva tus puntajes ni lo que viste.`,
    historyContents: (inWatchlist: number, watched: number, rated: number) =>
      `Este código lleva tu watchlist (${films(inWatchlist)}) y lo que viste (${films(watched)}), con ${ratings(rated)}, tus likes y las veces que volviste a ver una película. Quien lo recibe ve todos tus puntajes.`,
    linkIntro:
      'La forma más fácil de mandarlo es como link: quien lo abre cae en la comparación con tu código ya cargado. El código viaja después del # del link, la parte que un navegador nunca le manda a un servidor.',
    watchlistIntro: 'Mandá el código o su archivo: quien lo recibe lo suma en Elegir en grupo.',
    copyLink: 'Copiar el link',
    openLink: 'El link a tu código',
    copy: 'Copiar el código',
    copied: 'Copiado',
    download: 'Descargarlo como archivo',
    tooLong: 'Si es largo y tu app de mensajes lo corta, mandá el archivo.',
    yourCode: 'Tu código',
    pasteLabel: 'Pegá el código que te mandaron',
    open: 'Abrir el código',
    fileLabel: 'O el archivo que te mandaron',
    errors: {
      unreadable: `No pudimos leer ese código. Puede estar cortado o no ser un código de synopsia. ${HOW_TO_GET_A_CODE}`,
      unknownVersion: (version: number) =>
        `Ese código es de una versión de synopsia que no conocemos (versión ${version}). Recargá la página y, si sigue igual, hay que armarlo de nuevo.`,
      invalid: `Ese código tiene datos que no esperábamos, así que no lo abrimos. ${HOW_TO_GET_A_CODE}`,
    },
  },
  group: {
    pageTitle: 'Elegir una película para ver en grupo · synopsia',
    metaDescription:
      'Elegí una película para ver en grupo: las que están en la watchlist de Letterboxd de más de una persona, y tres opciones para decidir.',
    heading: 'Elegir en grupo',
    intro:
      'Sumá el código de perfil de cada persona. Te quedan las películas que están en más de una watchlist, primero las que quiere ver más gente. Los códigos se leen acá y no se suben a ningún lado.',
    people: 'Quiénes van',
    you: (inWatchlist: number) => `Vos: ${films(inWatchlist)} en tu watchlist`,
    person: (number: number, inWatchlist: number) =>
      `Persona ${number}: ${films(inWatchlist)} en su watchlist`,
    remove: 'Sacar',
    addPerson: 'Sumar una persona',
    bringYours: 'Para incluir tu propia watchlist, primero traé tu export.',
    full: (max: number) => `El grupo está completo: hasta ${max} personas.`,
    groupSize: (min: number, max: number, people: number) =>
      people < min
        ? `Un grupo necesita de ${min} a ${max} personas. Sumá al menos un código más.`
        : `Un grupo necesita de ${min} a ${max} personas. Sacá a alguien para seguir.`,
    results: 'Lo que podrían ver',
    film: 'Película',
    wantedBy: 'En cuántas watchlists',
    outOf: (people: number, group: number) => `${people} de ${group}`,
    option: (n: number) => `Opción ${n}`,
    onWatchlists: (people: number, group: number) => `En ${people} de las ${group} watchlists.`,
    more: 'Más películas que comparten',
    nothingShared: 'Todavía no hay ninguna película en dos de estas watchlists.',
  },
};
