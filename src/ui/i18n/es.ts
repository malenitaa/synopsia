// Catálogo en castellano rioplatense (voseo). Tiene que tener cada clave de en.ts.
import type { Messages } from './en.ts';

const COMO_EXPORTAR =
  'Exportalo desde letterboxd.com: en Settings, la pestaña Data, botón Export your data. Subí el zip que baja, o la carpeta si tu navegador lo descomprimió.';
const COMO_CONSEGUIR_UN_CODIGO =
  'Hay que armarlo de nuevo: pedile a la otra persona que lo genere otra vez desde synopsia y te lo mande entero.';

const peliculas = (n: number) => `${n} ${n === 1 ? 'película' : 'películas'}`;
// Un decimal con coma, y ninguno cuando es entero: 4,2, 5.
const estrellas = (value: number) => String(Math.round(value * 10) / 10).replace('.', ',');
// 3.865: un punto cada tres cifras.
const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const enLista = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} y ${names.at(-1)}`;
const porcentaje = (share: number) => `${Math.round(100 * share)} %`;
const puntajes = (n: number) => `${n} ${n === 1 ? 'puntaje' : 'puntajes'}`;

export const es: Messages = {
  nav: {
    label: 'Herramientas',
    import: 'Traer mi export',
    dice: 'Tirar el dado',
    compare: 'Comparar con otra persona',
    code: 'Armar mi código de perfil',
    group: 'Elegir en grupo',
    recommendations: 'Recomendaciones',
    similar: 'Películas parecidas',
  },
  home: {
    giant: ['Compará', 'Gustos'],
    example: {
      label: 'Par de ejemplo',
      among: 'Más compatibles que el 94 % de los pares',
      loved: 'Les encantaron a las dos',
      next: 'Para ver después',
    },
    band: [
      'Cineclub',
      'Seis herramientas de cine sobre tu propio export',
      'Sin cuenta, sin subir nada',
    ],
    tagline: 'Herramientas de cine que funcionan con tu propio export de Letterboxd.',
    intro:
      'Compará tu gusto con el de alguien, recibí recomendaciones y elegí qué ver. Tu export se lee en tu navegador y no se sube nunca.',
    startHeading: 'Cómo empezar',
    steps: [
      'En letterboxd.com, andá a Settings, después a la pestaña Data, y tocá Export your data. Baja un zip.',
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
      similar: 'películas como una que te encanta, con lo que tienen en común.',
    },
  },
  language: { label: 'Idioma' },
  footer: { notAffiliated: 'synopsia no está afiliada a Letterboxd.', privacy: 'Privacidad' },
  privacy: {
    pageTitle: 'Privacidad · synopsia',
    heading: 'Privacidad',
    intro:
      'synopsia funciona con el export que bajás de Letterboxd. Esta página dice qué pasa con él, en palabras simples.',
    inBrowserHeading: 'Qué queda en tu navegador',
    inBrowser: [
      'Tu export se lee en tu navegador. El archivo no se sube nunca.',
      'Tus puntajes, likes, revistas y fechas del diario no salen nunca de tu navegador. La compatibilidad, las recomendaciones y todas las comparaciones se calculan ahí.',
      'Tu historial vive en la memoria de la pestaña. Si la recargás o la cerrás, desaparece.',
    ],
    toServerHeading: 'Qué llega a nuestro servidor',
    toServer: [
      'Los títulos y años de tus películas, para encontrarlas en el catálogo. No va nada más con ellos: un pedido que lleve un puntaje o un nombre de usuario se rechaza.',
      'El id de catálogo de la película que elegís en Películas parecidas.',
      'Los datos de referencia son los mismos para cualquier visitante: el pedido que los trae no lleva nada tuyo.',
    ],
    neverHeading: 'Qué no se guarda nunca',
    never: [
      'Nuestro código no guarda ni registra lo que se le pide: ni títulos, ni puntajes, ni nombres de usuario. Si algo falla, registra el tipo de error y en qué parte del código pasó, nunca con qué estaba trabajando.',
      'No hay cuentas, ni publicidad, ni analítica.',
      'Una cookie, "locale", recuerda el idioma que elegiste. Guarda "en" o "es" y nada sobre vos.',
    ],
    codeHeading: 'Códigos de perfil',
    code: 'Un código de perfil lleva tu watchlist, o tu historial con puntajes si así lo elegís, dentro del propio código. Ves lo que lleva antes de compartirlo, y quien lo reciba lo puede leer. Nunca pasa por nuestro servidor.',
    hostHeading: 'El alojamiento',
    host: 'El sitio está alojado en Vercel. Como cualquier servicio de alojamiento, procesa datos técnicos de cada pedido, como la dirección IP y la dirección de la página pedida, para entregar la página.',
    dataHeading: 'De dónde salen los datos de referencia',
    data: 'Los datos de las películas vienen de Wikidata. La población de referencia viene de puntajes de MovieLens, que son anónimos y no son sobre vos. synopsia no lee Letterboxd: solo el export que traés.',
  },
  import: {
    pageTitle: 'Traé tu export · synopsia',
    heading: 'Traé tu export de Letterboxd',
    intro: 'Se lee en tu teléfono o tu compu. No se sube a ningún lado.',
    zipLabel: 'El zip que bajaste',
    folderLabel: 'O la carpeta, si tu navegador lo descomprimió',
    watched: 'Vistas',
    rated: 'Con puntaje',
    liked: 'Con like',
    rewatches: 'Revistas',
    inWatchlist: 'En la watchlist',
    errors: {
      unreadableZip: `No pudimos abrir el zip. Puede estar incompleto o no ser un zip. ${COMO_EXPORTAR}`,
      notAnExport: `No encontramos watched.csv, así que no parece un export de Letterboxd. ${COMO_EXPORTAR}`,
      missingColumns: (file, columns) =>
        `En ${file} faltan las columnas ${columns}. Puede que Letterboxd haya cambiado el formato o que el archivo esté editado. ${COMO_EXPORTAR}`,
      invalidValue: (file, row, column) =>
        `En ${file}, fila ${row}, la columna ${column} tiene un valor que no esperábamos. ${COMO_EXPORTAR}`,
    },
  },
  dice: {
    pageTitle: 'Tirá el dado · synopsia',
    heading: 'Tirá el dado',
    needExport: 'Para elegir de tu watchlist, primero traé tu export de Letterboxd.',
    intro: (films) => `Una película al azar entre las ${films} de tu watchlist.`,
    roll: 'Tirar el dado',
    rollAgain: 'Tirar de nuevo',
    emptyWatchlist:
      'Tu watchlist está vacía. Sumá películas a tu watchlist en Letterboxd, bajá el export de nuevo y volvé a traerlo.',
  },
  similar: {
    pageTitle: 'Películas parecidas · synopsia',
    heading: 'Películas parecidas',
    intro: (outOf) =>
      `Elegí una película que te encante, entre las ${outOf} más puntuadas de la población de referencia: estas son las que la gente que la puntuó puntúa igual, y lo que tienen en común.`,
    search: 'Título de la película',
    noMatch: 'Ninguna de esas películas tiene ese título.',
    similarTo: 'Parecidas a',
    none: 'No hay películas lo bastante parecidas a esta.',
    ratedBoth: (people, agreed) =>
      `${miles(people)} personas puntuaron las dos, y al ${porcentaje(agreed)} le gustaron o no le gustaron las dos.`,
    shared: (kind, ...names) => {
      const list = enLista(names);
      if (kind === 'directors') return `Dirigida por ${list}`;
      if (kind === 'composers') return `Música de ${list}`;
      if (kind === 'cast') return `Con ${list}`;
      if (kind === 'genres') return `Género: ${list}`;
      if (kind === 'countries') return `País: ${list}`;
      return `Las dos de los años ${list}`;
    },
    loading: 'Buscando películas parecidas…',
    unavailable:
      'Las películas parecidas no están disponibles ahora: necesitan el catálogo de películas y la población de referencia, y no se pudo llegar a uno de los dos.',
  },
  recommendations: {
    pageTitle: 'Recomendaciones · synopsia',
    heading: 'Recomendaciones',
    needExport: 'Para recibir recomendaciones, primero traé tu export de Letterboxd.',
    intro: (outOf) =>
      `Películas que no viste, entre las ${outOf} más puntuadas de la población de referencia: las que tu perfil de gustos predice que más te van a gustar.`,
    range:
      'Cada rango es donde caerían 9 de cada 10 de tus puntajes para esa película: una película sola es difícil de predecir.',
    predicted: (estimate, low, high) =>
      `Cerca de ${estrellas(estimate)}★, entre ${estrellas(low)}★ y ${estrellas(high)}★`,
    noRatings:
      'Tu export no tiene puntajes contra los que leer las predicciones, así que se muestran en orden y sin estrellas.',
    loading: 'Calculando tus recomendaciones…',
    unavailable:
      'Las recomendaciones no están disponibles ahora: necesitan el catálogo de películas y la población de referencia, y no se pudo llegar a uno de los dos.',
  },
  compare: {
    pageTitle: 'Comparar · synopsia',
    heading: 'Comparar con otra persona',
    intro:
      'Hace falta tu export y el de la otra persona, o el código de perfil que te mande. Se leen acá y no se suben a ningún lado.',
    you: 'Vos',
    other: 'La otra persona',
    yoursReady: (watched) => `Tu export ya está: ${watched} vistas.`,
    theirsReady: (watched) => `Su historial ya está: ${watched} vistas.`,
    orTheirExport: 'O su export, si lo tenés en este dispositivo:',
    watchlistOnlyCode:
      'Ese código lleva solo la watchlist. Para comparar hace falta uno con historial: pedile que lo arme eligiendo "Mi historial con puntajes".',
    whatYouWatched: 'Qué vieron',
    onlyYou: 'Solo vos',
    both: 'Las dos',
    onlyOther: 'Solo la otra persona',
    ofRatedByBoth: (films) => `De las ${films} que puntuaron las dos`,
    compatibilityHeading: 'Su compatibilidad',
    compatibilityValue: (estimate) => porcentaje(estimate),
    compatibilityInterval: (low, high) =>
      `Intervalo del 90 %: del ${porcentaje(low)} al ${porcentaje(high)}.`,
    compatibilityMeaning:
      'La probabilidad de que, ante una película que vean las dos, a las dos les guste más de lo que suele gustarles una película, o a las dos menos.',
    compatibilityLoading: 'Calculando su compatibilidad…',
    compatibilityUnavailable:
      'La compatibilidad no está disponible ahora: necesita el catálogo de películas y la población de referencia, y no se pudo llegar a uno de los dos. El resto de la comparación no los necesita.',
    amongPairs: (share, low, high) =>
      Math.round(100 * low) === Math.round(100 * high)
        ? `Más compatibles que el ${porcentaje(share)} de los pares.`
        : `Más compatibles que el ${porcentaje(share)} de los pares: en algún punto entre el ${porcentaje(low)} y el ${porcentaje(high)}.`,
    youHigher: 'Puntuaste más alto vos',
    same: 'Le pusieron lo mismo',
    otherHigher: 'Puntuó más alto la otra persona',
    countsNote:
      'Esto cuenta las estrellas tal como las pusieron. Si una de las dos puntúa siempre más alto, es su forma de usar las estrellas, no que les gusten cosas distintas. Las listas de abajo leen cada puntaje contra la media de quien lo puso.',
    film: 'Película',
    agreeHeading: 'En qué coinciden',
    noAgreements: 'Todavía no hay películas que las dos hayan puntuado por encima de su media.',
    clashHeading: 'Dónde chocan',
    noClashes: 'No hay choques: ninguna le gustó a una y le disgustó a la otra.',
    yourFavorites: 'Tus favoritas que la otra persona no vio',
    theirFavorites: 'Sus favoritas que vos no viste',
    noneOfYours: 'Ninguna: vio todas tus favoritas.',
    noneOfTheirs: 'Ninguna: viste todas sus favoritas.',
    noCatalog:
      'No pudimos llegar al catálogo de películas, así que esta comparación usa solo las películas que vieron las dos.',
  },
  recognition: {
    looking: 'Buscando tus películas en el catálogo.',
    summary: (recognized, total) => `Reconocimos ${recognized} de tus ${peliculas(total)}.`,
    ambiguous: (n) =>
      `${peliculas(n)} ${n === 1 ? 'comparte' : 'comparten'} título y año con otra, así que ${n === 1 ? 'la' : 'las'} dejamos aparte por ahora.`,
    unrecognized: (n) => `${peliculas(n)} que no reconocimos`,
    unrecognizedNote:
      'Siguen contando para el dado, para elegir en grupo y para comparar. Van a faltar donde se usen directores, elenco o géneros.',
    unavailable:
      'No pudimos llegar al catálogo de películas. El dado, elegir en grupo y comparar siguen andando con tus películas. Lo que necesita directores, elenco o géneros va a faltar hasta que vuelva.',
  },
  code: {
    pageTitle: 'Tu código de perfil · synopsia',
    heading: 'Tu código de perfil',
    needExport: 'Para armar tu código, primero traé tu export de Letterboxd.',
    intro:
      'Es un texto que le pasás a quien quieras. Se arma acá y no pasa por nuestro servidor: lo ve solo quien lo reciba.',
    whatToShare: 'Qué querés compartir',
    watchlistOnly: 'Solo mi watchlist, para elegir qué ver en grupo',
    withHistory: 'Mi historial con puntajes, para que comparen su gusto con el mío',
    watchlistOnlyContents: (inWatchlist) =>
      `Este código lleva tu watchlist (${peliculas(inWatchlist)}). No lleva tus puntajes ni lo que viste.`,
    historyContents: (inWatchlist, watched, rated) =>
      `Este código lleva tu watchlist (${peliculas(inWatchlist)}) y lo que viste (${peliculas(watched)}), con ${puntajes(rated)}, tus likes y tus revistas. Quien lo reciba ve todos tus puntajes.`,
    copy: 'Copiar el código',
    copied: 'Copiado',
    download: 'Bajarlo como archivo',
    tooLong: 'Si es largo y tu app de mensajes lo corta, mandá el archivo.',
    yourCode: 'Tu código',
    pasteLabel: 'Pegá el código que te mandó',
    open: 'Abrir el código',
    fileLabel: 'O el archivo que te mandó',
    errors: {
      unreadable: `No pudimos leer ese código. Puede estar cortado o no ser un código de synopsia. ${COMO_CONSEGUIR_UN_CODIGO}`,
      unknownVersion: (version) =>
        `Ese código es de una versión de synopsia que no conocemos (la ${version}). Recargá la página y, si sigue igual, hay que armarlo de nuevo.`,
      invalid: `Ese código tiene datos que no esperábamos y no lo abrimos. ${COMO_CONSEGUIR_UN_CODIGO}`,
    },
  },
  group: {
    pageTitle: 'Elegir en grupo · synopsia',
    heading: 'Elegir en grupo',
    intro:
      'Sumá el código de perfil de cada persona. Salen las películas que están en más de una watchlist, primero las que más gente quiere ver. Los códigos se leen acá y no se suben a ningún lado.',
    people: 'Quiénes van',
    you: (inWatchlist) => `Vos: ${peliculas(inWatchlist)} en tu watchlist`,
    person: (number, inWatchlist) => `Persona ${number}: ${peliculas(inWatchlist)} en su watchlist`,
    remove: 'Sacar',
    addPerson: 'Sumar a una persona',
    bringYours: 'Para incluir tu propia watchlist, primero traé tu export.',
    full: (max) => `El grupo está completo: hasta ${max} personas.`,
    groupSize: (min, max, people) =>
      people < min
        ? `Un grupo es de ${min} a ${max} personas. Sumá al menos un código más.`
        : `Un grupo es de ${min} a ${max} personas. Sacá a alguien para seguir.`,
    results: 'Qué podrían ver',
    film: 'Película',
    wantedBy: 'En cuántas watchlists',
    outOf: (people, group) => `${people} de ${group}`,
    nothingShared: 'Todavía no hay ninguna película que esté en dos de estas watchlists.',
  },
};
