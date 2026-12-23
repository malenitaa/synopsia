# Decisions

One line per decision record, newest last. The status is the one each record states.

| #                                                      | Decision                                                                             | Status                                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| [0001](0001-language.md)                               | TypeScript for the web app and the model                                             | accepted, public-profile reading retired by ADR-0006             |
| [0002](0002-hexagonal-shape.md)                        | Hexagonal architecture                                                               | accepted, public-profile reading retired by ADR-0006             |
| [0003](0003-sveltekit-on-vps.md)                       | SvelteKit with the Node adapter, on our own VPS                                      | replaced by ADR-0012, public-profile reading retired by ADR-0006 |
| [0004](0004-mit-license.md)                            | MIT license                                                                          | accepted                                                         |
| [0005](0005-repo-layout.md)                            | What goes in the repo and in which language                                          | accepted, language part superseded by ADR-0007                   |
| [0006](0006-exports-only.md)                           | Exports only: synopsia does not read Letterboxd                                      | superseded by ADR-0018                                           |
| [0007](0007-english-with-en-es.md)                     | English in the repo, EN/ES switch in the UI                                          | accepted, Spanish UI part superseded by ADR-0015                 |
| [0008](0008-attributes-from-wikidata.md)               | The model's attributes come from Wikidata                                            | accepted                                                         |
| [0009](0009-movielens-32m.md)                          | MovieLens 32M as reference population                                                | accepted                                                         |
| [0010](0010-no-paid-letterboxd-features.md)            | synopsia does not recreate paid Letterboxd features                                  | accepted                                                         |
| [0011](0011-the-model.md)                              | The model: a ridge taste profile and a Beta compatibility                            | accepted                                                         |
| [0012](0012-sveltekit-on-vercel.md)                    | SvelteKit on Vercel, with the catalog shipped in the repository                      | accepted, replaces ADR-0003                                      |
| [0013](0013-movielens-aggregates-in-the-repository.md) | The MovieLens aggregates ship in the repository, in a folder under their own license | accepted                                                         |
| [0014](0014-visual-direction-grindhouse.md)            | Visual direction: Grindhouse                                                         | superseded by ADR-0016                                           |
| [0015](0015-english-only-ui.md)                        | The UI is in English only                                                            | superseded by ADR-0025                                           |
| [0016](0016-visual-direction-box-office.md)            | Visual direction: Box office                                                         | accepted                                                         |
| [0017](0017-search-metadata.md)                        | What search engines read                                                             | accepted, no-Spanish part superseded by ADR-0025                 |
| [0018](0018-read-public-letterboxd-profiles.md)        | synopsia reads public Letterboxd profiles, by the person's request                   | accepted, replaces ADR-0006                                      |
| [0019](0019-one-odd-row-does-not-sink-the-rest.md)     | One odd row does not sink the rest                                                   | accepted                                                         |
| [0020](0020-hardening-after-the-december-audit.md)     | Hardening after the December audit                                                   | accepted                                                         |
| [0021](0021-showtimes-from-sitedigo.md)                | The Buenos Aires showtimes come from the file Sitedigo publishes                     | accepted, pending Sitedigo's reply                               |
| [0022](0022-the-profile-code-as-a-link.md)             | The profile code also travels as a link                                              | accepted                                                         |
| [0023](0023-our-own-showtimes.md)                      | Our own showtimes: synopsia reads the cinema chains itself                           | accepted                                                         |
| [0024](0024-the-catalog-lookup-carries-the-imdb-id.md) | The catalog lookup also carries the id IMDb gives a film                             | accepted                                                         |
| [0025](0025-english-and-spanish-by-address.md)         | The UI is in English and Spanish, and the address says which                         | accepted                                                         |
| [0026](0026-share-image-and-site-name.md)              | A share image, the name of the site and titles in the words people search            | accepted                                                         |
