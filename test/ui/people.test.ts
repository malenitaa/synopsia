import { describe, expect, it } from 'vitest';
import { en } from '#ui/i18n/en.ts';
import { initialsOf } from '#ui/people.ts';

describe('a person without a photo', () => {
  it('is shown by the initials of their first and last name', () => {
    expect(initialsOf('Christopher Nolan')).toBe('CN');
    expect(initialsOf('Guillermo del Toro')).toBe('GT');
    expect(initialsOf('Zendaya')).toBe('Z');
    expect(initialsOf('  Agnès   Varda ')).toBe('AV');
    expect(initialsOf('')).toBe('');
  });
});

describe('what two people have in common, in few words', () => {
  it('gives the films of each person as two numbers, and how common it is as a short tag', () => {
    expect(en.compare.matches.yours).toBe('yours');
    expect(en.compare.matches.theirs).toBe('theirs');
    expect(en.compare.matches.shareShort(0.19)).toBe('19% of people');
    expect(en.compare.matches.belowShort(0.01)).toBe('Under 1% of people');
  });
});
