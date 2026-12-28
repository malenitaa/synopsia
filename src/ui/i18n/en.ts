import type { Kind } from '#domain/taste-profile.ts';

// The catalog of every string a person reads.
const HOW_TO_EXPORT =
  'Export it from letterboxd.com: in Settings, the Data tab, the Export your data button. Upload the zip it downloads, or the folder if your browser unzipped it.';
const HOW_TO_EXPORT_IMDB =
  'Export it from imdb.com: in Your ratings, the Export option, then download the file from the exports page. Upload that CSV as it is.';
const HOW_TO_GET_A_CODE =
  'It has to be built again: ask the other person to generate it again from synopsia and send it whole.';

// One decimal, and none when it is whole: 4.2, 5.
const stars = (value: number) => String(Math.round(value * 10) / 10);
// 3,865: a comma every three digits.
const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const films = (n: number) => `${thousands(n)} ${n === 1 ? 'film' : 'films'}`;
const joined = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
const percent = (share: number) => `${Math.round(100 * share)}%`;
// Shares of people can be small: below 1% they keep one decimal, and nothing reads as 0%.
const fine = (share: number) =>
  share >= 0.01 ? percent(share) : `${Math.max(0.1, Math.round(1000 * share) / 10).toFixed(1)}%`;
const ratings = (n: number) => `${thousands(n)} ${n === 1 ? 'rating' : 'ratings'}`;

export const en = {
  // A count or a rating on its own, such as in a table.
  numbers: { count: thousands, stars },
  nav: {
    label: 'Tools',
    import: 'Bring my export',
    dice: 'Roll the dice',
    compare: 'Compare with someone',
    code: 'Build my profile code',
    group: 'Pick as a group',
    recommendations: 'Watch next',
    similar: 'Similar films',
    showtimes: 'Showtimes',
  },
  home: {
    pageTitle: 'synopsia · Film taste tools from your own export',
    metaDescription:
      'Compare your film taste with a friend, get recommendations and pick what to watch, from your Letterboxd or IMDb export. No account; the file is never uploaded.',
    ticket: {
      stackLabel: 'A ticket for each tool',
      club: 'Film club',
      bring: 'You bring',
      get: 'You get',
      stub: 'Stub',
      tear: 'Tear to see',
      open: 'Open',
    },
    // One ticket per tool. What is under the stub is an example or a fact about the tool,
    // never anyone's result, though the label no longer says so: the author chose a cleaner
    // ticket.
    tickets: {
      dice: {
        line1: 'Can’t decide?',
        line2: 'Roll for it.',
        admit: 'Admit one',
        bring: 'Your watchlist',
        get: 'One random film',
        revealLabel: 'Tonight',
        revealBig: '?',
        revealSmall: 'A random film from your watchlist',
      },
      compare: {
        line1: 'How close',
        line2: 'are your tastes?',
        admit: 'Admit two',
        bring: 'Your export and their code',
        get: 'Where you agree and clash',
        revealLabel: 'Result',
        revealBig: '58%',
        revealSmall: 'between 43% and 72%',
      },
      code: {
        line1: 'Your taste,',
        line2: 'in one code.',
        admit: 'Admit one',
        bring: 'Your export',
        get: 'A code to share',
        revealLabel: 'You choose',
        revealBig: '#',
        revealSmall: 'Watchlist only, or history with ratings',
      },
      group: {
        line1: 'Whose taste',
        line2: 'picks tonight?',
        admit: 'Admit 2 to 6',
        bring: 'A profile code each',
        get: 'Films on several watchlists',
        revealLabel: 'Group of',
        revealBig: '2–6',
        revealSmall: 'Films the most people want, first',
      },
      recommendations: {
        line1: 'Your next',
        line2: 'favorite.',
        admit: 'Admit one',
        bring: 'Your ratings',
        get: 'Predictions with a range',
        revealLabel: 'Prediction',
        revealBig: '4.2★',
        revealSmall: 'between 3.1★ and 5★',
      },
      similar: {
        line1: 'More like',
        line2: 'that one.',
        admit: 'Admit one',
        bring: 'One film you pick',
        get: 'Films close to it',
        revealLabel: 'Close to it',
        revealBig: '≈',
        revealSmall: 'With the reason, in words',
      },
      showtimes: {
        line1: 'Going out?',
        line2: 'See what is on.',
        admit: 'Admit one',
        bring: 'Nothing, or your export',
        get: 'Buenos Aires showtimes',
        revealLabel: 'This week',
        revealBig: '7',
        revealSmall: 'days of screenings, by cinema and time',
      },
    },
    intro:
      'Compare your taste with someone, get recommendations and pick what to watch. Your export is read in your browser and is never uploaded.',
    startHeading: 'How to start',
    steps: [
      'On letterboxd.com, go to Settings, then the Data tab, and press Export your data. It downloads a zip.',
      'Bring that zip here. It stays in your browser.',
      'Pick a tool.',
    ],
    toolsHeading: 'The tools',
    tools: {
      dice: 'a random film from your watchlist, for when you cannot decide.',
      compare:
        'how compatible the two of you are, with the films you agree on and the ones you clash on.',
      code: 'a text with your watchlist or your history, to pass to someone so they can compare with you.',
      group: 'the films that are on the watchlist of more than one person in a group.',
      recommendations:
        'films you have not watched that your taste predicts you would like, each with a range in stars.',
      similar: 'films like one you love, with what they have in common.',
      showtimes:
        'what is on in Buenos Aires cinemas this week; with your export, in the order your taste predicts.',
    },
  },
  // The preview a shared link shows: its image is built from these words by
  // scripts/build-share-image.ts.
  share: {
    headline: 'Film taste tools from your own Letterboxd export',
    imageAlt: 'synopsia: film taste tools from your own Letterboxd export',
  },
  footer: { notAffiliated: 'synopsia is not affiliated with Letterboxd.', privacy: 'Privacy' },
  error: {
    kicker: (status: number) => `Void · ${status}`,
    notFound: {
      pageTitle: 'No such page · synopsia',
      heading: 'No such page',
      body: 'Nothing is showing at this address. The link may have been cut on its way, or the page may have moved.',
    },
    failed: {
      pageTitle: 'Something failed · synopsia',
      heading: 'Something failed',
      body: 'The page could not be shown. It is on our side, not yours: try again in a moment.',
    },
    home: 'Back to the tickets',
  },
  privacy: {
    pageTitle: 'Privacy · synopsia',
    metaDescription:
      'What synopsia does with your Letterboxd export: it is read in your browser, never uploaded, and nothing about you is stored.',
    heading: 'Privacy',
    intro:
      'synopsia works from the export you download from Letterboxd. This page says what happens to it, in plain words.',
    inBrowserHeading: 'What stays in your browser',
    inBrowser: [
      'Your export is read in your browser. The file is never uploaded.',
      'Your ratings, likes, rewatches and diary dates never leave your browser. Compatibility, recommendations and every comparison are computed there.',
      'Your history lives in the memory of the tab. Reload or close it and it is gone.',
    ],
    toServerHeading: 'What reaches our server',
    toServer: [
      'The titles and years of your films, and of the ones in an export or a code you open to compare or to pick as a group, to find them in the film catalog, and from an IMDb export the id IMDb gives each film. Nothing else goes with them: a request that carries a rating or a username is rejected.',
      'The catalog id of the film you pick in Similar films, and of the film the dice picks and the three options of a group, to show their directors, poster and synopsis, and of the few films a comparison shows with their poster. Our server asks TMDB for the poster; your browser never does.',
      'When you compare, the Wikidata ids of the directors and cast shown, to get their names. They come from the films already looked up in the catalog, and no rating goes with them.',
      'The reference data is the same for every visitor: the request that gets it carries nothing about you.',
      'The showtimes are the same for every visitor too: our server reads them from a file we build from what the cinemas publish, and the request that gets them carries nothing about you. Their order for your taste is worked out in your browser.',
      'A Letterboxd username you give to compare with: the server reads that public profile\x27s films, ratings and likes from Letterboxd, and does not store them, not even in a cache. To stop anyone from using it to read Letterboxd at scale, it counts how many pages each address asks for, and forgets the count after ten minutes.',
    ],
    neverHeading: 'What is never stored',
    never: [
      'Our code does not store or log what it is asked: no titles, no ratings, no usernames. If something fails, it records the kind of error and where in the code it happened, never what it was working on.',
      'There are no accounts, no ads and no analytics.',
    ],
    codeHeading: 'Profile codes',
    code: 'A profile code carries your watchlist, or your history with ratings if you choose so, inside the code itself. You see what it carries before you share it, and whoever you give it to can read it. It never goes through our server.',
    linksHeading: 'Links that leave the site',
    links:
      'Some links open another site, and only if you press them. Where to watch, in Similar films, opens Dónde ver with the TMDB id of that film. In the showtimes, the links to the site of a cinema open its page for the film you picked, or its home page. In Bring my export, one opens the export page on Letterboxd. Nothing about you or your history goes with them, though the site you open sees the address of your connection, as with any link.',
    hostHeading: 'The host',
    host: 'The site is hosted on Vercel. Like any web host, it processes technical data of each request, such as the IP address and the address of the page asked for, to deliver the page.',
    dataHeading: 'Where the reference data comes from',
    data: 'Film data comes from Wikidata. The reference population comes from MovieLens ratings, which are anonymous and are not about you. synopsia reads a public Letterboxd profile only when you give its username to compare with; the rest works from the export you bring. Posters, synopses and photos of people come from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.',
  },
  import: {
    pageTitle: 'Import your Letterboxd or IMDb export · synopsia',
    metaDescription:
      'Bring your Letterboxd or IMDb export to synopsia. The zip is read in your browser, never uploaded, and no account is needed.',
    heading: 'Bring your Letterboxd export',
    intro: 'It is read on your phone or computer. It is not uploaded anywhere.',
    exportLink: 'Open the export page on Letterboxd',
    fileLabel: 'The Letterboxd zip you downloaded, or the ratings CSV that IMDb exports',
    fileOrCodeLabel:
      'Their Letterboxd zip, the ratings CSV that IMDb exports, or the code file they sent you',
    dropHint: 'Choose it, or drop it here',
    folderLink: 'Or choose the unzipped folder',
    watched: 'Watched',
    rated: 'Rated',
    liked: 'Liked',
    rewatches: 'Rewatches',
    inWatchlist: 'In your watchlist',
    errors: {
      unreadableFile: (file: string) =>
        `We could not read ${file} because a quoted field never ends. Export the file again and retry.`,
      unreadableZip: `We could not open the zip. It may be incomplete or not a zip. ${HOW_TO_EXPORT}`,
      notAnExport: `We did not find watched.csv, so it does not look like a Letterboxd export. ${HOW_TO_EXPORT}`,
      missingColumns: (file: string, columns: string) =>
        `${file} is missing the columns ${columns}. Letterboxd may have changed the format, or the file was edited. ${HOW_TO_EXPORT}`,
      invalidValue: (file: string, row: number, column: string) =>
        `In ${file}, row ${row}, the ${column} column has a value we did not expect. ${HOW_TO_EXPORT}`,
      imdbMissingColumns: (columns: string) =>
        `The file is missing the columns ${columns}, so it does not look like the ratings IMDb exports. ${HOW_TO_EXPORT_IMDB}`,
      imdbUnreadable: `We could not read the file because a quoted field never ends. It may be incomplete. ${HOW_TO_EXPORT_IMDB}`,
      imdbInvalidValue: (row: number, column: string) =>
        `In row ${row}, the ${column} column has a value we did not expect. ${HOW_TO_EXPORT_IMDB}`,
      missingFiles: (files: string) =>
        `Some files of the export are missing: ${files}. Files picked one by one leave out the ones in a folder of their own, so bring the zip as you downloaded it, or choose or drop the whole unzipped folder.`,
      unknownFile:
        'We cannot read that file. This field takes the Letterboxd export (the zip or its unzipped folder) or the ratings CSV that IMDb exports.',
      unknownFileOrCode:
        'We cannot read that file. This field takes the Letterboxd export (the zip or its unzipped folder), the ratings CSV that IMDb exports, or a synopsia profile code file.',
      severalExports:
        'That is more than one export at once. Bring one: the Letterboxd zip or folder, the ratings CSV of IMDb, or a code.',
    },
  },
  dice: {
    pageTitle: 'Random film from your Letterboxd watchlist · synopsia',
    metaDescription:
      'Roll the dice on your Letterboxd watchlist: a random film to watch tonight, for when you cannot decide.',
    heading: 'Roll the dice',
    needExport: 'To pick from your watchlist, bring your Letterboxd export first.',
    intro: (n: number) =>
      n === 1
        ? 'The only film in your watchlist.'
        : `A random film out of the ${thousands(n)} in your watchlist.`,
    roll: 'Roll the dice',
    rollAgain: 'Roll again',
    tonight: 'Tonight',
    directedBy: (names: string) => `Directed by ${names}`,
    posterAlt: (title: string) => `Poster of ${title}`,
    emptyWatchlist:
      'Your watchlist is empty. Add films to your watchlist on Letterboxd, download the export again and bring it back.',
  },
  similar: {
    pageTitle: 'Films similar to one you love · synopsia',
    metaDescription:
      'Find films similar to one you love: the ones people who rated it rate the same way, with what they have in common.',
    heading: 'Similar films',
    intro: (outOf: number) =>
      `Pick a film you love, among the ${thousands(outOf)} most rated in the reference population: these are the films the people who rated it rate the same way, and what they have in common.`,
    search: 'Film title',
    noMatch: 'No film among them has that title.',
    similarTo: 'Similar to',
    openForWhy: 'Open a film to see why it is here.',
    none: 'No film is similar enough to this one.',
    whereToWatch: 'Where to watch',
    whereToWatchLabel: (film: string) => `Where to watch ${film}, on Dónde ver, in a new tab`,
    agreement: (agreed: number) => percent(agreed),
    ratedBoth: (people: number) => `${thousands(people)} rated both`,
    agreed: (agreed: number) => `${percent(agreed)} liked or disliked both`,
    tag: (kind: Kind, name: string) => (kind === 'decades' ? `${name}s` : name),
    shared: (kind: Kind, ...names: string[]) => {
      const list = joined(names);
      if (kind === 'directors') return `Directed by ${list}`;
      if (kind === 'composers') return `Music by ${list}`;
      if (kind === 'cast') return `With ${list}`;
      if (kind === 'genres') return `Genre: ${list}`;
      if (kind === 'countries') return `Country: ${list}`;
      return `Both from the ${list}s`;
    },
    loading: 'Looking for similar films…',
    unavailable:
      'Similar films are not available right now: they need the film catalog and the reference population, and one of them could not be reached.',
  },
  recommendations: {
    pageTitle: 'What to watch next, from your ratings · synopsia',
    metaDescription:
      'Film recommendations from your Letterboxd ratings: films you have not watched that your taste predicts you would like, with a range in stars.',
    heading: 'Watch next',
    needExport: 'To get recommendations, bring your Letterboxd export first.',
    intro: (outOf: number) =>
      `Films you have not watched, among the ${thousands(outOf)} most rated in the reference population, the ones your taste profile predicts you would like the most.`,
    range:
      'Each range is where 9 out of 10 of your ratings of that film would land: one film is hard to predict.',
    predicted: (estimate: number, low: number, high: number) =>
      `About ${stars(estimate)}★, between ${stars(low)}★ and ${stars(high)}★`,
    noRatings:
      'Your ratings are all the same, or there are none, so the predictions are shown in order without stars.',
    loading: 'Working out your recommendations…',
    unavailable:
      'Recommendations are not available right now: they need the film catalog and the reference population, and one of them could not be reached.',
  },
  showtimes: {
    pageTitle: 'Buenos Aires showtimes, by your taste · synopsia',
    metaDescription:
      'Films on in Buenos Aires cinemas this week, with the cinema, day and time of each screening, in the order your Letterboxd ratings predict you would like them.',
    heading: 'What is on in Buenos Aires',
    creditBefore: 'Showtimes from ',
    creditSeparator: (i: number, n: number): string =>
      i === 0 ? '' : i === n - 1 ? ' and ' : ', ',
    creditAfter: (updated: string) =>
      `, updated ${updated}. Check the time with the cinema before you go.`,
    orderedHeading: 'In the order you would like them',
    ordered:
      'In the order your taste profile predicts you would like them, each with the range where your rating would land.',
    noRatings: 'Your ratings are all the same, or there are none, so no star ranges can be shown.',
    needExport:
      'Bring your Letterboxd export to see them in the order your taste predicts you would like them.',
    orderUnavailable:
      'The order for your taste is not available right now, so they are shown by title: it needs the film catalog and the reference population, and one of them could not be reached.',
    alsoOnHeading: 'Also on',
    alsoOn:
      'Films you already watched, or that we could not find in our film catalog, so there is no prediction for them.',
    range: (low: number, high: number) => `${stars(low)} to ${stars(high)}`,
    estimate: (estimate: number) => `${stars(estimate)}★`,
    more: (n: number) => (n === 0 ? 'The only one' : `+${n.toLocaleString('en')} more`),
    dayLabel: 'Day',
    anyDay: 'Any day',
    pickScreening: 'Pick a screening',
    ticket: 'Your ticket out',
    buy: "Buy on the cinema's site",
    close: 'Close',
    today: 'Today',
    city: 'City',
    area: 'Neighborhood or town',
    everywhere: (city: string) => `All of ${city}`,
    parts: {
      city: 'Buenos Aires City',
      around: 'Greater Buenos Aires',
    },
    wholePart: {
      city: 'All of the city',
      around: 'All of Greater Buenos Aires',
    },
    nothingHere: 'Nothing on with this day and place. Pick another day or another place.',
    day: (day: string) =>
      new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      }),
    missing: (...cinemas: string[]) =>
      `This time the source could not read all the listings of ${joined(cinemas)}, so some of their films may be missing.`,
    nothingOn: 'The source lists no screenings for these days.',
    ordering: 'Working out the order for your taste…',
    loading: 'Reading the showtimes…',
    unavailable: 'We could not read the showtimes right now.',
    pickAmongFilms: 'You can still pick among single films:',
  },
  compare: {
    pageTitle: 'Letterboxd compatibility: compare film taste · synopsia',
    metaDescription:
      "How compatible is your film taste with someone else's? Compare two Letterboxd profiles: the films you agree on and the ones you clash on.",
    heading: 'Compare with someone',
    intro:
      'You need your export and the other person’s export, or the profile code they send you. They are read here and not uploaded anywhere.',
    you: 'You',
    other: 'The other person',
    yoursReady: (watched: number) => `Your history is in: ${thousands(watched)} watched.`,
    theirsReady: (watched: number) => `Their history is in: ${thousands(watched)} watched.`,
    orYourUsername: 'Or your Letterboxd username. synopsia reads your public profile for you.',
    yourUsernameLabel: 'Your Letterboxd username',
    readYourUsername: 'Read my profile',
    readingYourUsername: 'Reading your public Letterboxd profile…',
    orTheirUsername: 'Or their Letterboxd username. synopsia reads their public profile for you.',
    usernameLabel: 'Their Letterboxd username',
    readUsername: 'Read their profile',
    readingUsername: 'Reading their public Letterboxd profile…',
    letterboxd: {
      invalidUsername:
        'That is not a Letterboxd username. It is the name in the profile link, as in letterboxd.com/the-name/.',
      noSuchProfile: 'There is no Letterboxd profile with that username.',
      unreadable:
        'That Letterboxd profile could not be read. It may be private, or Letterboxd may be unreachable right now. An export works instead.',
      noFilms: 'That profile has no films to read, or it is private.',
    },
    watchlistOnlyCode:
      'That code only carries the watchlist. To compare you need one with history: ask them to build it choosing "My history with ratings".',
    whatYouWatched: 'What you watched',
    onlyYou: 'Only you',
    both: 'Both',
    onlyOther: 'Only the other person',
    ofRatedByBoth: (n: number) =>
      n === 1 ? 'Of the only film you both rated' : `Of the ${thousands(n)} you both rated`,
    compatibilityHeading: 'Your compatibility',
    compatibilityValue: (estimate: number) => percent(estimate),
    compatibilityInterval: (low: number, high: number) =>
      `90% interval: ${percent(low)} to ${percent(high)}.`,
    compatibilityMeaning:
      'The chance that, for a film you both watch, you both like it more than you usually like a film, or both less.',
    compatibilityLoading: 'Working out your compatibility…',
    compatibilityUnavailable:
      'The compatibility is not available right now: it needs the film catalog and the reference population, and one of them could not be reached. The rest of the comparison does not need them.',
    amongPairs: (share: number, low: number, high: number) =>
      Math.round(100 * low) === Math.round(100 * high)
        ? `More compatible than ${percent(share)} of pairs.`
        : `More compatible than ${percent(share)} of pairs: somewhere between ${percent(low)} and ${percent(high)}.`,
    pair: {
      heading: 'As a film pair',
      between: 'Somewhere between these two:',
      tooSoon: 'Too soon to name your film pair: it needs more films you both watched.',
      // The pairs are chosen by where the pair falls among pairs, from the lowest band up.
      bands: {
        enemies: {
          who: 'Oliver and Barbara Rose',
          film: 'The War of the Roses',
          year: 1989,
          how: 'They wreck each other.',
        },
        rivals: {
          who: 'Salieri and Mozart',
          film: 'Amadeus',
          year: 1984,
          how: 'Rivals, each sure the other has it wrong.',
        },
        eitherWay: {
          who: 'Harry and Sally',
          film: 'When Harry Met Sally…',
          year: 1989,
          how: 'They argue about everything, and it could still work.',
        },
        friends: {
          who: 'Woody and Buzz',
          film: 'Toy Story',
          year: 1995,
          how: 'Friends, after some friction.',
        },
        inseparable: {
          who: 'Frodo and Sam',
          film: 'The Lord of the Rings',
          year: 2001,
          how: 'Inseparable.',
        },
      },
    },
    matches: {
      heading: 'What you have in common',
      intro:
        'The directors and the cast whose films you each rated above your own average, three times or more. It counts films: liking the films someone is in is not the same as liking them.',
      directors: 'Directors',
      cast: 'Cast',
      films: (a: number, b: number) =>
        `${thousands(a)} of your films and ${thousands(b)} of theirs, each rated above your own average.`,
      share: (share: number, low: number, high: number) =>
        fine(low) === fine(high)
          ? `${fine(share)} of people have three or more of their films rated that high.`
          : `${fine(share)} of people have three or more of their films rated that high: between ${fine(low)} and ${fine(high)}.`,
      below: (share: number) =>
        `Fewer than ${fine(share)} of people have three or more of their films rated that high.`,
      yours: 'yours',
      theirs: 'theirs',
      seeFilms: 'See the films',
      turnBack: 'Turn back',
      filmsNote: 'The films each of you rated above your own average.',
      yourFilms: 'Yours',
      theirFilms: 'Theirs',
      shareShort: (share: number) => `${fine(share)} of people`,
      belowShort: (share: number) => `Under ${fine(share)} of people`,
      none: 'No director or cast member yet with three or more films you each rated above your own average.',
      unavailable:
        'How common each one is cannot be shown right now: the table of reference people could not be reached.',
      sideBySide: 'Side by side',
      sideBySideIntro:
        'For each of you, the director and the actor or actress with the most films rated above your own average.',
      you: 'You',
      them: 'Them',
      director: 'Director',
      actor: 'Actor or actress',
      favoriteFilms: (n: number) => films(n),
      noFavorite: 'None with three or more yet',
    },
    bridge: {
      heading: 'Bridge films',
      intro:
        'For each of you, a favorite of the other that you have not seen and would probably like.',
      forYou: 'For you',
      forThem: 'For them',
      noneForYou: 'No bridge film to suggest for you yet.',
      noneForThem: 'No bridge film to suggest for them yet.',
      yours: (estimate: number, low: number, high: number) =>
        `One of your favorites. They would probably give it about ${stars(estimate)}★, between ${stars(low)}★ and ${stars(high)}★.`,
      theirs: (estimate: number, low: number, high: number) =>
        `One of their favorites. You would probably give it about ${stars(estimate)}★, between ${stars(low)}★ and ${stars(high)}★.`,
      yoursUnrated: 'One of your favorites, and their taste says they would like it.',
      theirsUnrated: 'One of their favorites, and your taste says you would like it.',
    },
    youHigher: 'You rated higher',
    same: 'You gave the same',
    otherHigher: 'The other person rated higher',
    countsNote:
      'This counts the stars as given. If one of you always rates higher, that is how they use the stars, not a difference in taste. The lists below read each rating against the mean of whoever gave it.',
    film: 'Film',
    agreeHeading: 'Where you agree',
    noAgreements: 'No films yet that you both rated above your own mean.',
    clashHeading: 'Where you clash',
    noClashes: 'No clashes: no film that one of you liked and the other disliked.',
    mustWatch: 'Must watch',
    yourFavorites: 'Your favorites the other person has not seen',
    theirFavorites: 'Their favorites you have not seen',
    noneOfYours:
      'No unseen favorites to show. Favorites are films you liked or rated above your own average.',
    noneOfTheirs:
      'No unseen favorites to show. Their favorites are films they liked or rated above their own average.',
    noCatalog:
      'The film catalog could not be reached, so this comparison uses only the films you both watched.',
  },
  recognition: {
    looking: 'Looking up your films in the catalog.',
    summary: (recognized: number, total: number) =>
      `We recognized ${thousands(recognized)} of your ${films(total)}.`,
    ambiguous: (n: number) =>
      `${films(n)} ${n === 1 ? 'shares' : 'share'} title and year with another film, so we set ${n === 1 ? 'it' : 'them'} aside for now.`,
    unrecognized: (n: number) => `${films(n)} we did not recognize`,
    unrecognizedNote:
      'They still count for the dice, the group pick and the comparison. They will be missing wherever directors, cast or genres are used.',
    unavailable:
      'We could not reach the film catalog. The dice, the group pick and the comparison still work with your films. What needs directors, cast or genres will be missing until it is back.',
  },
  code: {
    pageTitle: 'Share your film taste as a profile code · synopsia',
    metaDescription:
      'Turn your Letterboxd watchlist or history into a profile code to pass to someone, so they can compare their taste with yours.',
    heading: 'Your profile code',
    needExport: 'To build your code, bring your Letterboxd export first.',
    intro:
      'It is a text you hand to whoever you want. It is built here and does not go through our server. Whoever receives it sees what it carries, and opening it looks up the titles of its films in our catalog, never the ratings.',
    whatToShare: 'What do you want to share',
    watchlistOnly: 'Only my watchlist, to pick what to watch as a group',
    withHistory: 'My history with ratings, so they can compare their taste with mine',
    watchlistOnlyContents: (inWatchlist: number) =>
      `This code carries your watchlist (${films(inWatchlist)}). It does not carry your ratings or what you watched.`,
    historyContents: (inWatchlist: number, watched: number, rated: number) =>
      `This code carries your watchlist (${films(inWatchlist)}) and what you watched (${films(watched)}), with ${ratings(rated)}, your likes and your rewatches. Whoever receives it sees all your ratings.`,
    linkIntro:
      'The easiest way to send it is as a link: whoever opens it lands on the comparison with your code already in. The code rides after the # of the link, the part a browser never sends to a server.',
    watchlistIntro: 'Send the code or its file: whoever gets it adds it in Pick as a group.',
    copyLink: 'Copy the link',
    openLink: 'The link to your code',
    copy: 'Copy the code',
    copied: 'Copied',
    download: 'Download it as a file',
    tooLong: 'If it is long and your messaging app cuts it, send the file.',
    yourCode: 'Your code',
    pasteLabel: 'Paste the code they sent you',
    open: 'Open the code',
    fileLabel: 'Or the file they sent you',
    errors: {
      unreadable: `We could not read that code. It may be cut off or not a synopsia code. ${HOW_TO_GET_A_CODE}`,
      unknownVersion: (version: number) =>
        `That code is from a version of synopsia we do not know (version ${version}). Reload the page and, if it is still the same, it has to be built again.`,
      invalid: `That code has data we did not expect, so we did not open it. ${HOW_TO_GET_A_CODE}`,
    },
  },
  group: {
    pageTitle: 'Pick a film to watch as a group · synopsia',
    metaDescription:
      'Pick a film to watch as a group: the films on the Letterboxd watchlist of more than one person, and three options to choose from.',
    heading: 'Pick as a group',
    intro:
      'Add the profile code of each person. You get the films that are on more than one watchlist, first the ones the most people want. Codes are read here and not uploaded anywhere.',
    people: 'Who is in',
    you: (inWatchlist: number) => `You: ${films(inWatchlist)} on your watchlist`,
    person: (number: number, inWatchlist: number) =>
      `Person ${number}: ${films(inWatchlist)} on their watchlist`,
    remove: 'Remove',
    addPerson: 'Add a person',
    bringYours: 'To include your own watchlist, bring your export first.',
    full: (max: number) => `The group is full: up to ${max} people.`,
    groupSize: (min: number, max: number, people: number) =>
      people < min
        ? `A group needs from ${min} to ${max} people. Add at least one more code.`
        : `A group needs from ${min} to ${max} people. Remove someone to continue.`,
    results: 'What you could watch',
    film: 'Film',
    wantedBy: 'On how many watchlists',
    outOf: (people: number, group: number) => `${people} of ${group}`,
    option: (n: number) => `Option ${n}`,
    onWatchlists: (people: number, group: number) => `On ${people} of the ${group} watchlists.`,
    more: 'More films you share',
    nothingShared: 'No film is on two of these watchlists yet.',
  },
};

export type Messages = typeof en;
