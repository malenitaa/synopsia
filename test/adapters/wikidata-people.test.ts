import { describe, expect, it } from 'vitest';
import { readTmdbPeople } from '#adapters/wikidata/people.ts';
import { tmdbPeopleQuery } from '#adapters/wikidata/queries.ts';

describe('the TMDB id of each person, from Wikidata', () => {
  it('asks for the TMDB person id of each id, and nothing else', () => {
    const query = tmdbPeopleQuery(['Q25191', 'Q36949']);
    expect(query).toContain('VALUES ?f { wd:Q25191 wd:Q36949 }');
    expect(query).toContain('wdt:P4985');
  });

  it('refuses an id that is not a Wikidata item, so nothing else can ride in the query', () => {
    expect(() => tmdbPeopleQuery(['Q1 } DELETE {'])).toThrow(/not a Wikidata item/);
    expect(() => tmdbPeopleQuery([])).toThrow(/no ids/);
  });

  it('reads one numeric TMDB id per person, and leaves out anything else', () => {
    const csv = [
      'f,tmdb',
      'http://www.wikidata.org/entity/Q25191,525',
      'http://www.wikidata.org/entity/Q36949,2963',
      'http://www.wikidata.org/entity/Q36949,99999',
      'http://www.wikidata.org/entity/Q5,not-a-number',
      'http://www.wikidata.org/entity/Q6,',
      '',
    ].join('\r\n');
    // A person with two ids keeps the first; an id that is not a number is not one.
    expect([...readTmdbPeople(csv)]).toEqual([
      ['Q25191', '525'],
      ['Q36949', '2963'],
    ]);
  });

  it('stops at an answer without the expected columns', () => {
    expect(() => readTmdbPeople('f,name\r\nhttp://www.wikidata.org/entity/Q1,x\r\n')).toThrow(
      /columns/,
    );
  });
});
