import { describe, expect, it } from 'vitest';
import { readLabels } from '#adapters/wikidata/labels.ts';
import { labelsQuery } from '#adapters/wikidata/queries.ts';

describe('the names of people, genres and countries from Wikidata', () => {
  it('asks for an English and a multilingual label of each id, and nothing else', () => {
    const query = labelsQuery(['Q8006', 'Q17']);
    expect(query).toContain('VALUES ?f { wd:Q8006 wd:Q17 }');
    expect(query).toContain("LANG(?en) = 'en'");
    expect(query).toContain("LANG(?mul) = 'mul'");
  });

  it('refuses an id that is not a Wikidata item, so nothing else can ride in the query', () => {
    expect(() => labelsQuery(['Q1 } DELETE {'])).toThrow(/not a Wikidata item/);
    expect(() => labelsQuery([])).toThrow(/no ids/);
  });

  it('reads the English label, or the multilingual one when there is no English one', () => {
    const csv = [
      'f,label,any',
      'http://www.wikidata.org/entity/Q8006,Akira Kurosawa,',
      'http://www.wikidata.org/entity/Q17,,日本',
      'http://www.wikidata.org/entity/Q999,,',
      '',
    ].join('\r\n');
    expect([...readLabels(csv)]).toEqual([
      ['Q8006', 'Akira Kurosawa'],
      ['Q17', '日本'],
    ]);
  });

  it('stops at an answer without the expected columns', () => {
    expect(() => readLabels('f,name\r\nhttp://www.wikidata.org/entity/Q1,x\r\n')).toThrow(
      /columns/,
    );
  });
});
