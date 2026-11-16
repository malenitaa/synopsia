// English catalog. Its shape is the contract: es.ts must have every key.
const HOW_TO_EXPORT =
  'Export it from letterboxd.com: in Settings, the Data tab, the Export your data button. Upload the zip it downloads, or the folder if your browser unzipped it.';
const HOW_TO_GET_A_CODE =
  'It has to be built again: ask the other person to generate it again from afinidad and send it whole.';

export const en = {
  nav: {
    label: 'Tools',
    import: 'Bring my export',
    dice: 'Roll the dice',
    compare: 'Compare with someone',
    code: 'Build my profile code',
  },
  language: { label: 'Language' },
  import: {
    pageTitle: 'Bring your export · afinidad',
    heading: 'Bring your Letterboxd export',
    intro: 'It is read on your phone or computer. It is not uploaded anywhere.',
    zipLabel: 'The zip you downloaded',
    folderLabel: 'Or the folder, if your browser unzipped it',
    watched: 'Watched',
    rated: 'Rated',
    liked: 'Liked',
    rewatches: 'Rewatches',
    inWatchlist: 'In your watchlist',
    errors: {
      unreadableZip: `We could not open the zip. It may be incomplete or not a zip. ${HOW_TO_EXPORT}`,
      notAnExport: `We did not find watched.csv, so it does not look like a Letterboxd export. ${HOW_TO_EXPORT}`,
      missingColumns: (file: string, columns: string) =>
        `${file} is missing the columns ${columns}. Letterboxd may have changed the format, or the file was edited. ${HOW_TO_EXPORT}`,
      invalidValue: (file: string, row: number, column: string) =>
        `In ${file}, row ${row}, the ${column} column has a value we did not expect. ${HOW_TO_EXPORT}`,
    },
  },
  dice: {
    pageTitle: 'Roll the dice · afinidad',
    heading: 'Roll the dice',
    needExport: 'To pick from your watchlist, bring your Letterboxd export first.',
    intro: (films: number) => `A random film out of the ${films} in your watchlist.`,
    roll: 'Roll the dice',
    rollAgain: 'Roll again',
    emptyWatchlist:
      'Your watchlist is empty. Add films to your watchlist on Letterboxd, download the export again and bring it back.',
  },
  compare: {
    pageTitle: 'Compare · afinidad',
    heading: 'Compare with someone',
    intro:
      'You need your export and the other person’s export, or the profile code they send you. They are read here and not uploaded anywhere.',
    you: 'You',
    other: 'The other person',
    yoursReady: (watched: number) => `Your export is in: ${watched} watched.`,
    theirsReady: (watched: number) => `Their history is in: ${watched} watched.`,
    orTheirExport: 'Or their export, if you have it on this device:',
    watchlistOnlyCode:
      'That code only carries the watchlist. To compare you need one with history: ask them to build it choosing "My history with ratings".',
    whatYouWatched: 'What you watched',
    onlyYou: 'Only you',
    both: 'Both',
    onlyOther: 'Only the other person',
    ofRatedByBoth: (films: number) => `Of the ${films} you both rated`,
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
    yourFavorites: 'Your favorites the other person has not seen',
    theirFavorites: 'Their favorites you have not seen',
    noneOfYours: 'None: they have seen all your favorites.',
    noneOfTheirs: 'None: you have seen all their favorites.',
  },
  code: {
    pageTitle: 'Your profile code · afinidad',
    heading: 'Your profile code',
    needExport: 'To build your code, bring your Letterboxd export first.',
    intro:
      'It is a text you hand to whoever you want. It is built here and does not go through our server: only the person who receives it sees it.',
    whatToShare: 'What do you want to share',
    watchlistOnly: 'Only my watchlist, to pick what to watch as a group',
    withHistory: 'My history with ratings, so they can compare their taste with mine',
    watchlistOnlyContents: (inWatchlist: number) =>
      `This code carries your watchlist (${inWatchlist} films). It does not carry your ratings or what you watched.`,
    historyContents: (inWatchlist: number, watched: number, rated: number) =>
      `This code carries your watchlist (${inWatchlist} films) and your ${watched} watched films, with ${rated} ratings, your likes and your rewatches. Whoever receives it sees all your ratings.`,
    copy: 'Copy the code',
    copied: 'Copied',
    download: 'Download it as a file',
    tooLong: 'If it is long and your messaging app cuts it, send the file.',
    yourCode: 'Your code',
    pasteLabel: 'Paste the code they sent you',
    open: 'Open the code',
    fileLabel: 'Or the file they sent you',
    errors: {
      unreadable: `We could not read that code. It may be cut off or not an afinidad code. ${HOW_TO_GET_A_CODE}`,
      unknownVersion: (version: number) =>
        `That code is from a version of afinidad we do not know (version ${version}). Reload the page and, if it is still the same, it has to be built again.`,
      invalid: `That code has data we did not expect, so we did not open it. ${HOW_TO_GET_A_CODE}`,
    },
  },
};

export type Messages = typeof en;
