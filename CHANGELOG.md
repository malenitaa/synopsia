# Changelog

The changes that matter to people who use synopsia. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the versions follow
[Semantic Versioning](https://semver.org/); before 1.0, a minor version can break
compatibility.

## [Unreleased]

### Added

- A shared link to the site shows a large image, in the language of the page. Search results name
  the site synopsia, and each tool's title says what it does in the words people search
  (`docs/adr/0026`).
- The site in Spanish, at `/es`: every page, in the Spanish of Buenos Aires. A browser that
  prefers Spanish lands there when it arrives from outside, and the footer links to the same page
  in the other language. The language is in the address and nowhere else: still no cookie and
  nothing stored (`docs/adr/0025`). The showtimes in Spanish give each film the title its cinemas
  show it under.
- The stub of the ticket on the home page moves like paper: it rips along the perforation, bends
  and trails as you pull it around, and glides when you throw it. With reduced motion it goes
  straight to its place.
- The showtimes are a wall of posters: each film with its next screening and, with your export,
  the prediction of how much you would like it, with its range. Pick a day at the top; a
  screening that already started no longer shows. The rest of a film's screenings open in
  a window over the wall, a day at a time, with the times of each cinema as buttons.
- Each film on `/similar` with a TMDB id links to where to watch it on Dónde ver, in a new tab.
  The link carries only the film's TMDB id, nothing about you.
- The showtimes one city at a time, picked at the top of `/showtimes`, and inside Buenos Aires one
  neighborhood, or one of the towns around it, listed apart from the city's own. The place only
  filters, the order of your taste stays, and the choice is not stored nor sent. Each film now reads in one row
  until you open its screenings.
- Our own Buenos Aires showtimes: a scheduled job reads Atlas and Cinemark Hoyts a few times a
  day and publishes one file the showtimes page can read instead of Sitedigo's, with each cinema
  linked to its page for the film. Films are recognized by their Spanish title, now kept from
  Wikidata, or by their TMDB id (`docs/adr/0023`).
- Films from an IMDb export are found in the catalog by the id IMDb gives them, so a film whose
  IMDb title or year differs from the catalog's is no longer left out. The lookup now carries
  that id next to the title and the year, and still nothing about you.
- A director's card in what you have in common turns, by tap or keyboard, to name the films each
  of you rated above your own average.
- The showtimes are on the home page: a ticket of their own in the stack and a line among the
  tools. On a wide screen the header of the home page lists every tool, like the other pages.
- An address with no page shows a page of our own, with the way back to the tickets, instead
  of bare text.
- Your profile code as a link, at `/code`: whoever opens it lands on the comparison with your
  code already in. The code rides after the `#` of the link, so it never reaches the server
  (`docs/adr/0022`).
- Buenos Aires showtimes at `/showtimes`: the films on in the city's cinemas over the next seven
  days, with cinema, day and time, read from Sitedigo. With your export they come in the order your
  taste predicts, each with its range of stars. If the listings cannot be read, the page says so
  and points to the tools that pick among single films (`docs/adr/0021`).
- Compare with someone by their Letterboxd username at `/compare`, so they do not have to send
  an export: synopsia reads their public profile for you. It reads only public film lists and
  ratings, says who it is, and stores nothing; it is against Letterboxd's terms (`docs/adr/0018`).
- Search engines and shared links read what each page is: a title and description per page,
  a canonical address, Open Graph tags, `robots.txt`, `sitemap.xml`, and structured data on the
  home page with Spanish terms, so a search in Spanish can find the site.
- What you have in common at `/compare`: the directors and cast with three or more films each of
  you rated above your own average, with how many people of MovieLens have the same, and the
  director and the actor or actress of each of you side by side.
- Bridge films at `/compare`, one for each of you: a favorite of the other that you have not
  seen and your taste says you would like, with the range of stars you would probably give it.
  When no such film is predicted above what you usually like, it says so.
- Next to your compatibility at `/compare`, a film pair that matches where you fall among pairs,
  from Oliver and Barbara Rose to Frodo and Sam. With a wide interval it names the two pairs it
  falls between, or says it is too soon.
- Read your Letterboxd export at `/import`, as a zip or as the folder Safari unzips. It is read in the browser and is not uploaded.
- A link on `/import` opens the Letterboxd page that exports your data.
- A browser tab icon: the s of the name.
- A sticker by the title of each tool page: a die, a star or a clapperboard.
- Roll the dice at `/dice`: a random film from your watchlist, shown as a card with its year, its
  directors, its poster and its synopsis when the film is in the catalog.
- Compare two exports at `/compare`: what each person watched, who rates higher, where they agree, where they clash, and one person's favorites that the other has not seen. Agreements and clashes read each rating against the mean of the person who gave it.
- A few films of a comparison come with their poster as a sticker: the first and last where you
  agree and where you clash, the bridge film, the film pair, and the first two favorites the other
  person has not seen. The first of those is marked as a must watch.
- Build your profile code at `/code` and pass it to whoever you want: you choose whether it carries only your watchlist or your history with ratings, and you see what it carries before sharing it. At `/compare` you can paste the other person's code instead of having their export.
- Pick as a group in `/group`: add the profile code of 2 to 6 people and see the films that are on
  more than one watchlist, first the ones the most people want.
- The lower half of a comparison is wider and has pictures: the directors you have in common as
  big cards with their photo, the cast as pills, your favorites and theirs as two tickets, the
  bridge films facing each other and three big posters over each list of favorites.
- The group's first three films come as options, each a card with its poster, its directors and
  its synopsis; the rest stay a list.
- After you bring your export, see how many of your films were recognized in the film catalog and
  which ones were not. If the catalog cannot be reached, everything else keeps working.
- The site has a design, the box office: a blue ground, cream tickets and a slab typeface, on a
  phone and on a desktop. The home page is a stack of tickets, one per tool: pick one to bring it
  to the front, and press its stub or drag it off to tear it.
- Read what happens to your data at `/privacy`, linked at the bottom of every page: what stays in
  your browser, what reaches the server and what is never stored.
- Find films similar to one you love at `/similar`: the ones the people who rated it rate the same
  way, each with what they have in common and how many people rated both.
- Get recommendations at `/recommendations`: films you have not watched, the ones your taste
  predicts you would like the most, each with a range in stars. They are computed in your
  browser.
- See your compatibility at `/compare`: a percentage with its 90% interval, and how many pairs of
  people are less compatible. It is computed in your browser; how it works is in
  `docs/methodology.md`.

### Changed

- One file field per person at `/import` and `/compare`, instead of one for each format: it
  takes the Letterboxd zip, the IMDb ratings CSV and, for the other person, the file of a profile
  code, and tells them apart by their content. You can also drop them on it. The unzipped folder
  can be dropped too, or chosen with a link under the field. Loose CSVs of the export are not
  read as the whole export: the field names the missing files and asks for the zip or the folder.

### Fixed

- A CSV with an unclosed quote now reports which file to export again instead of importing a
  partial history.
- Similar films shows its results for Pulp Fiction, Taxi Driver and 381 more, where someone directs
  and also acts or writes the music: the page stayed empty. A comparison no longer ends in an error
  when two favorites have the same title and year or are the same film in the catalog.
- A screening goes away from the showtimes when it starts, also while the page stays open: the time
  was read only when the page loaded.
- Films that have just opened are recognized in the showtimes, "Avengers: Doomsday" and "Duna:
  parte tres" among them: the catalog is up to date and now also keeps well-known films that have
  not been released yet.
- A film Letterboxd titles with British spelling, such as "The Boy in the Striped Pyjamas", is
  recognized: the catalog now keeps the British and Canadian titles Wikidata gives a film.
- The director cards no longer show a light line along their edge, and a portrait framed tight
  on the face is no longer cut at the mouth.
- A profile read by its Letterboxd username keeps the likes: the hearts on the profile's films
  were left out, so the history was not the one an export gives.
- The home page on a phone: the stub of the front ticket tears with a tap and lies just under its
  ticket, without covering what it uncovers, and a finger on it scrolls the page. A tap no longer
  leaves a highlighted box on the tickets, and the header of the home page shows only the way
  in, since the tools are the tickets.
- On a phone, a short page ends above the browser bars instead of under them.
- Films that Letterboxd names by their common title are recognized: The Empire Strikes Back,
  Se7en, Twelve Monkeys or Kill Bill: Vol. 1 were missed, so their ratings were left out and a
  film already watched could be recommended. The catalog also has the films Wikidata types only
  as anime or animated features, such as those of Studio Ghibli.
- A film with a very long title or an impossible year no longer makes a profile code that
  cannot be opened, nor fails the catalog lookup of the whole history.
- One odd rating or year on a public Letterboxd page no longer makes the whole profile
  unreadable, and a film that shows on two pages counts once.
- Films of an export without a Letterboxd URI are all kept, not only the first.
- A profile code pasted with the quotes, backticks or final period a chat adds still opens.
- A large file that is not an export is told apart at once.
- The code page offers a link only when the code carries your history, which is what the comparison
  it opens needs. A code with only your watchlist is sent as text or as a file, for Pick as a group.
- A link with a profile code also opens when the comparison is already open in that tab.
- A Letterboxd username that takes long to read no longer replaces the export, the code or the
  username brought after it.
- Recommendations, showtimes and comparisons explain when ratings are all equal or absent,
  and when there are no unseen favorites or bridge films to show.
- If a cinema chain changes the format of its listing, the showtimes name it as missing, and an
  empty listing is never published over the last good one.
- When the showtimes cannot be read, the page shows the last ones the server still has, with the time
  they were updated. One odd answer from their source no longer leaves the page without them for
  half an hour.
- Companion (2025), Red Cliff (2008), Nightmare (2000), Team Thor (2016) and The First Temptation
  of Christ (2019) are recognized again, and a rebuild of the catalog lists the films it would stop
  recognizing.
- The dice never shows a film with the director and synopsis of the one before, and a poster that
  fails to load no longer leaves every later roll without one.
- Counts and ratings are written the same way everywhere: "1 film", 9,997 in English and 9.997 in
  Spanish, and 4,5 in the Spanish tables of a comparison. In Spanish, rewatches no longer read as
  reviews.
- The home page, the code page, the README and SECURITY.md say what the site does and no more: the
  file is never uploaded, and the titles of the films, also those in a code you open, are looked up
  in the catalog. The privacy page names the links that leave the site and what goes with them.

### Security

- The poster of the film pair in a comparison is now a file of the site, and the page always asks
  for the five there are, so the requests do not tell which pair came out.
- Only JPEG, PNG and WebP images are passed on from TMDB, with a policy that runs nothing,
  and TMDB requests time out.
- The link to the page in the other language always stays on the site, the address counted for the
  limit on Letterboxd reads leaves the server's memory when its ten minutes are over, and an answer
  of the catalog lookup carries each film once.
- A zip built to fill memory is refused, and a Letterboxd answer from another host is not read.
- A zip is refused when its files would inflate past 50 MB in all, not only one by one, and a
  folder brought to the file field reads only the files of the export, never a video or an
  installer next to them.
- Letterboxd pages read by username have a limit for everyone together, besides the one for each
  address, and a page over 5 MB is not read.
- The username form cannot put a username in the address, every answer asks for HTTPS, and the
  page limit counts an IPv6 caller by its /64.
- The request for the names of people is refused when it carries anything but their ids, and an
  image from TMDB stops being read at 5 MB also when it does not say its size.
- A redirect of Letterboxd, TMDB or the showtimes source to another host is not followed, the
  showtimes link only to the sites of the cinema chains, and every answer, not only the pages, says
  what it may load and that its type is not to be guessed.

[Unreleased]: https://github.com/malenitaa/synopsia/commits/main
